# BRILTON

> 안경사 13년 경력을 바탕으로 만든 **가상 피팅 · 얼굴형 추천 안경 쇼핑몰**

**BRILTON**은 독일어 **Brille**(안경)와 **raten**(조언하다)을 합친 이름입니다.
안경에 대한 전문적인 조언과 스타일을 제안하는 공간이라는 뜻을 담았고, 사진 한 장으로 안경을 써 보고(가상 피팅) 얼굴형에 어울리는 프레임을 추천받는 것이 핵심 기능입니다.

- 배포 주소: [배포 후 입력]
- 작업 기간: [YYYY.MM.DD ~ YYYY.MM.DD] · 1인 개발
- 개발 노트·트러블슈팅: [Notion 링크]

<!-- 화면 캡처나 GIF를 docs/screenshots 폴더에 넣고 아래 경로를 맞춰 주세요 -->
| 가상 피팅 | 얼굴형 추천 | 상품 상세 |
|---|---|---|
| ![fitting](docs/screenshots/fitting.png) | ![advice](docs/screenshots/advice.png) | ![detail](docs/screenshots/detail.png) |

---

## 주요 기능

### 가상 피팅
- 얼굴 사진을 올리면 **MediaPipe Face Landmarker**로 눈동자(홍채) 위치를 찾아 안경의 크기, 위치, 기울기를 자동으로 맞춥니다.
- **PD(동공간 거리)를 입력**하고, 상품에 등록된 **렌즈·브릿지 크기로 계산한 프레임 폭(mm)** 을 사용해 실제 크기에 가깝게 표시합니다.
  `안경 폭(px) = 프레임 폭(mm) × (사진 속 동공 간격(px) ÷ PD(mm))`
- 안경 이미지의 투명 여백을 자동으로 잘라 실제 안경 폭과 이미지 폭이 같도록 보정합니다.
- 드래그 이동, 마우스 휠·핀치·버튼 크기 조절, **FINE 모드**(미세 조정), 초기화, 확대 보기, 결과 이미지 저장(PNG)
- 얼굴 톤에 맞춘 밝기·색 보정과 그림자로 이질감을 줄였습니다.

### 얼굴형 분석과 프레임 추천
- 얼굴 랜드마크로 길이·광대·턱 폭 비율을 계산해 **각진형 / 갸름한형 / 긴 얼굴형 / 둥근형 / 계란형**을 판정합니다.
- 안경 업계에서 널리 쓰이는 원칙(각진 얼굴은 곡선 프레임, 둥근 얼굴은 각진 프레임 등)을 바탕으로 **어울리는 프레임 / 피하면 좋은 프레임**을 안내하고, 등록된 상품 중 추천 상품을 보여 줍니다.
- 판정 기준값은 사진 여러 장으로 조정한 참고용 값입니다.

### 쇼핑몰
- 상품 목록(검색, 정렬), 상품 상세(여러 장 이미지, 확대 보기), 장바구니, 주문, 마이페이지
- **토스페이먼츠 테스트 결제**: 서버가 DB 가격으로 금액을 계산해 결제 대기 주문 생성 → 결제창 → 서버 승인(금액 검증, 중복 승인 방지) → 주문 확정, 상품 단위 **부분 취소(환불)**
- 회원가입, 로그인, 아이디·비밀번호 찾기(이메일·문자 인증), 마지막 활동 후 30분 자동 로그아웃

### 관리자
- 상품 등록·수정·삭제, 이미지 여러 장 업로드(최대 10장, 순서 변경, 대표 이미지 지정)
- 소재, 프레임 형태, 렌즈·브릿지·다리 길이 입력 (가상 피팅과 추천에 사용)

---

## 기술 스택

| 구분 | 사용 기술 |
|---|---|
| Frontend | React (Vite), Axios, MediaPipe Tasks Vision, 토스페이먼츠 결제창 SDK |
| Backend | Java [Java 버전 입력], Spring Boot 3.x, Spring Data JPA, Lombok, Gradle |
| Database | MariaDB |
| 외부 연동 | JavaMailSender(Gmail SMTP), CoolSMS, 토스페이먼츠(테스트 모드) |
| Tools | IntelliJ IDEA, HeidiSQL, Git |

---

## 프로젝트 구조

```
GlassNav/
├─ Glass-Frontend/     # React (Vite)
└─ GlassNav-backend/   # Spring Boot (Gradle)
```

---

## 실행 방법

### 1. 사전 준비
- Node.js, JDK, MariaDB 설치
- 데이터베이스 생성
  ```sql
  CREATE DATABASE glass_db DEFAULT CHARACTER SET utf8mb4;
  ```
- 업로드 이미지를 저장할 폴더 준비 (기본값 `C:/GlassJPG/`, 환경변수 `UPLOAD_DIR`로 변경 가능)

### 2. 백엔드

환경변수를 설정한 뒤 실행합니다.

```bash
cd GlassNav-backend
./gradlew bootRun        # Windows: gradlew.bat bootRun
```

| 환경변수 | 설명 | 기본값 |
|---|---|---|
| `DB_URL` | DB 주소 | `jdbc:mariadb://localhost:3306/glass_db` |
| `DB_USERNAME` | DB 사용자 | `root` |
| `DB_PASSWORD` | DB 비밀번호 | (없음) |
| `DDL_AUTO` | JPA 스키마 설정 | `update` |
| `UPLOAD_DIR` | 업로드 이미지 폴더 | `C:/GlassJPG/` |
| `CORS_ORIGINS` | 허용할 프론트 주소 | `http://localhost:5173` |
| `MAIL_USERNAME`, `MAIL_PASSWORD` | 인증 메일 발송(Gmail 앱 비밀번호) | 필수 |
| `COOLSMS_API_KEY`, `COOLSMS_API_SECRET`, `COOLSMS_SENDER_NUMBER` | 문자 인증 | 선택 |
| `TOSS_SECRET_KEY` | 토스페이먼츠 **테스트** 시크릿 키 | 결제 사용 시 필수 |

### 3. 프론트엔드

```bash
cd Glass-Frontend
npm install
npm run dev              # http://localhost:5173
```

`Glass-Frontend/.env.example`을 참고해 `.env.development`를 만드세요.

| 변수 | 설명 |
|---|---|
| `VITE_API_URL` | 백엔드 주소 (프록시를 쓰면 비워도 됩니다) |
| `VITE_TOSS_CLIENT_KEY` | 토스페이먼츠 **테스트** 클라이언트 키 |

> 시크릿 키는 프론트 환경변수(`VITE_`)에 넣지 마세요. 브라우저에 그대로 노출됩니다.

### 4. 상품 이미지
상품 이미지는 저장소에 포함하지 않았습니다. 관리자 계정으로 로그인해 **ADD GLASS**에서 직접 등록하거나, `docs/sample-images/`의 샘플을 사용하세요. (가상 피팅에는 배경이 투명한 PNG를 권장합니다.)

---

## 주요 API

| 기능 | 메서드 · 경로 |
|---|---|
| 상품 | `GET/POST /api/glasses`, `PUT/DELETE /api/glasses/{gid}` |
| 이미지 업로드 | `POST /api/upload` |
| 회원 | `POST /api/users/signup`, `POST /api/users/login`, `GET /api/users/{unm}` |
| 장바구니 | `/api/cart` |
| 주문 내역 | `GET /api/orders/{unm}` |
| 결제 | `POST /api/payments/ready/{unm}`, `POST /api/payments/confirm`, `POST /api/payments/cancel/{oid}` |

---

## 트러블슈팅 (일부)

| 문제 | 원인 | 해결 |
|---|---|---|
| 서버가 시작되지 않음 (`JavaMailSender` 빈 없음) | `application.yml`에서 `spring` 설정이 다른 항목 하위로 들여쓰기됨 | 설정 계층을 바로잡고 API 키는 환경변수로 분리 |
| 이미지 2장 이상 등록 상품만 이미지가 깨짐 | 쉼표로 이어 저장한 문자열 전체를 하나의 주소로 사용 | 배열 분리·대표 이미지 공통 함수 작성, 서버 주소 없이 경로만 저장 |
| 정면 사진인데 얼굴을 찾지 못함 | 휴대폰 사진의 EXIF 방향, 큰 해상도, 엄격한 인식 기준 | 캔버스로 다시 그려 1024px 이하로 줄이고 인식 기준 완화 |
| 작업 중 로그인이 만료됨 | 로그인 시점 기준으로 고정된 만료 시간 | 마지막 활동 기준으로 연장되도록 변경 |
| 결제 후 주문 내역이 비어 있음 | 메뉴 이동 시 서버에서 주문을 다시 불러오지 않음 | 메뉴 클릭 시 주문 조회 후 화면 전환 |

자세한 과정은 [Notion 링크]에 정리했습니다.

---

## 개선 계획

- 비밀번호 암호화(BCrypt)와 서버 측 인증(Spring Security, JWT)
- 이미지 저장소를 서버 로컬에서 클라우드 저장소로 분리
- 결제 승인 후 DB 저장 실패 시 복구 처리, 결제 웹훅 적용
- 상품별 림 두께 반영 등 가상 피팅 크기 정확도 개선
- 서비스 코드 테스트 작성 및 배포 자동화

---

## 참고

- 결제는 **토스페이먼츠 테스트 모드**로 동작하며 실제 결제·청구가 발생하지 않습니다.
- 이 프로젝트는 교육·포트폴리오 목적으로 제작했으며, 상품 이미지와 브랜드 사진은 저장소에 포함하지 않았습니다.
