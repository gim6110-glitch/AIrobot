/*  로봇팔 따라하기 · 아두이노 UNO R3 프로그램
    신호선: 1번 몸 D4, 2번 어깨 D5, 3번 팔꿈치 D6, 4번 집게 D7
    서보 전원은 별도 5V 어댑터, GND는 모두 연결. 시리얼 115200

    받는 말 (한 줄에 하나)
      HELLO              프로그램 이름 확인
      ON  a b c d        이 각도에서 서보 신호 켜기 (전원을 켠 뒤 처음 한 번)
      GO  a b c d        이 각도까지 천천히 함께 움직이기
      STOP               지금 자리에서 멈추기
      OFF                서보 신호 끄기 (팔이 내려앉으니 받친다)
      ?                  지금 각도 묻기
    보내는 말
      RA32 1 / OK ... / AT a b c d (도착) / STOPPED a b c d / POS a b c d 켜짐 움직임 / ERR 까닭
*/
#include <Servo.h>

const byte PIN[4] = {4, 5, 6, 7};
const int LOW_DEG[4]  = {20, 35, 20, 55};     // 관절마다 보낼 수 있는 가장 작은 각도
const int HIGH_DEG[4] = {160, 150, 165, 130}; // 가장 큰 각도. 자세의 안전은 웹페이지가 한 번 더 검사한다
const unsigned long TICK = 20;                // 20ms마다 최대 1도 → 1초에 50도
const unsigned long QUIET = 1500;             // 움직이는 동안 PC가 1.5초 조용하면 멈춤

Servo servo[4];
float now[4], from[4];
int   goal[4];
bool  on = false, moving = false;
int   step = 0, steps = 0;
unsigned long lastTick = 0, lastHeard = 0;
char  line[40];
byte  len = 0;
bool  tooLong = false;

void put(byte k) { servo[k].writeMicroseconds(544 + (int)(now[k] * 10.3111 + 0.5)); }

void say(const char *word) {
  Serial.print(word);
  for (byte k = 0; k < 4; k++) { Serial.print(' '); Serial.print((int)(now[k] + 0.5)); }
}

void halt() {
  moving = false;
  say("STOPPED"); Serial.println();
}

// "GO 90 85 115 120"에서 숫자 네 개를 읽는다. 모자라거나 남거나 범위 밖이면 거절
bool four(char *p, int out[4]) {
  for (byte k = 0; k < 4; k++) {
    char *end;
    long v = strtol(p, &end, 10);
    if (end == p) { Serial.println("ERR NEED4"); return false; }
    if (v < LOW_DEG[k] || v > HIGH_DEG[k]) { Serial.print("ERR LIMIT "); Serial.println(k + 1); return false; }
    out[k] = v; p = end;
  }
  while (*p == ' ') p++;
  if (*p) { Serial.println("ERR NEED4"); return false; }
  return true;
}

void obey() {
  int a[4];
  if (!strcmp(line, "HELLO")) Serial.println("RA32 1");
  else if (!strcmp(line, "STOP")) halt();
  else if (!strcmp(line, "?")) { say("POS"); Serial.print(' '); Serial.print(on); Serial.print(' '); Serial.println(moving); }
  else if (!strcmp(line, "OFF")) {
    moving = false; on = false;
    for (byte k = 0; k < 4; k++) servo[k].detach();
    Serial.println("OK OFF");
  }
  else if (!strncmp(line, "ON ", 3)) {
    if (on) { Serial.println("ERR ALREADY"); return; }
    if (!four(line + 3, a)) return;
    for (byte k = 0; k < 4; k++) { now[k] = goal[k] = a[k]; put(k); servo[k].attach(PIN[k]); put(k); }
    on = true; Serial.println("OK ON");
  }
  else if (!strncmp(line, "GO ", 3)) {
    if (!on) { Serial.println("ERR OFF"); return; }
    if (!four(line + 3, a)) return;
    float far = 0;
    for (byte k = 0; k < 4; k++) { from[k] = now[k]; goal[k] = a[k]; far = max(far, fabs(goal[k] - now[k])); }
    steps = max(1, (int)ceil(far)); step = 0; moving = true; lastTick = millis();
    Serial.println("OK GO");
  }
  else Serial.println("ERR WORD");
}

void setup() {
  Serial.begin(115200);
  Serial.println("RA32 1");          // 켜질 때는 서보 신호를 내지 않는다
}

void loop() {
  while (Serial.available()) {
    char c = Serial.read();
    lastHeard = millis();
    if (c == '\r') continue;
    if (c != '\n') { if (len < sizeof(line) - 1) line[len++] = c; else tooLong = true; continue; }
    line[len] = 0;
    if (tooLong) Serial.println("ERR LONG"); else if (len) obey();
    len = 0; tooLong = false;
  }
  if (!moving) return;
  if (millis() - lastHeard > QUIET) { halt(); return; }
  if (millis() - lastTick < TICK) return;
  lastTick += TICK; step++;
  for (byte k = 0; k < 4; k++) { now[k] = from[k] + (goal[k] - from[k]) * step / steps; put(k); }
  if (step >= steps) { moving = false; say("AT"); Serial.println(); }
}
