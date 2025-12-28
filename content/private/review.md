# 코드 리뷰: 신랄한 비판 (Brutal Code Review)

> **검토자 페르소나**: 10년차 숙련된 시니어 개발자  
> **검토 날짜**: 2025-12-16  
> **프로젝트**: video-edit (지능형 비디오 편집 어시스턴트)

---

## 📋 요약 (Executive Summary)

이 프로젝트는 **Clean Architecture**를 지향하려는 시도가 보이지만, 여러 근본적인 문제들이 존재합니다. FastAPI 사용은 기본적인 수준이며, Python의 강력한 기능들을 제대로 활용하지 못하고 있습니다. 아키텍처는 과도하게 복잡하면서도 정작 중요한 부분에서는 일관성이 부족합니다.

**전체 평가: C+ (100점 만점에 65점)**

---

## 🏗️ 1. 아키텍처 리뷰 (Architecture Review)

### ❌ 심각한 문제들 (Critical Issues)

#### 1.1 Port-Adapter 패턴의 잘못된 구현

**문제점:**
```python
# src/modules/indexing/dependencies.py
@lru_cache
def get_scene_indexer() -> SceneIndexer:  # ❌ Port가 아닌 구체 클래스 반환
    return SceneIndexer(get_embedding_service())
```

Port-Adapter 패턴을 사용한다면서 **구체 클래스를 반환**하고 있습니다. 이는 **Dependency Inversion Principle (DIP)** 위반입니다.

**올바른 접근:**
```python
@lru_cache
def get_scene_indexer() -> SceneIndexerPort:  # ✅ Port 반환
    return SceneIndexer(get_embedding_service())
```

#### 1.2 의존성 주입의 혼란스러운 이중 구조

프로젝트에 **두 가지 DI 메커니즘**이 공존합니다:

1. **FastAPI의 `Depends`** (`chat/dependencies.py` 에서)
2. **수동 팩토리 함수** (`indexing/dependencies.py` 에서)

```python
# chat/dependencies.py - FastAPI Depends 사용
def get_agent_service(
    project_id: str = Path(...),
    mongo_client: MongoClient = Depends(get_mongo_client)
) -> AgentService:
    ...

# indexing/dependencies.py - 수동 DI
@lru_cache
def get_pipeline_orchestrator() -> PipelineOrchestrator:
    return PipelineOrchestrator(...)
```

**문제:**
- 일관성 없음
- 새로운 개발자가 어떤 방식을 따라야 할지 혼란
- 테스트 시 모킹 전략이 모듈마다 달라짐

**비판:** 왜 두 개의 서로 다른 모듈이 다른 DI 전략을 사용해야 하나요? 이는 **아키텍처 결정의 일관성 부족**을 보여줍니다. 주석으로 "Worker에서는 Depends를 못써서..."라고 변명하고 있지만, 이는 설계 문제를 우회한 것입니다.

#### 1.3 두 개의 Entry Point, 하나의 혼란

```python
# src/modules/indexing/main.py - Worker용
app = FastAPI(lifespan=lifespan)

# src/modules/chat/main.py - Server용
app = FastAPI(title="Attenz API", version="1.0.0")
```

**문제:**
- 같은 FastAPI 앱을 **두 개 따로** 실행
- 공유되는 설정이나 미들웨어가 중복될 가능성
- 실제로 `indexing/main.py`는 API + Background Worker 혼합

**질문:** Worker가 왜 FastAPI 앱이어야 하나요? Background worker는 `celery`, `arq`, 또는 단순 Python 프로세스로도 충분합니다. FastAPI를 사용한다면, 최소한 `/health` 엔드포인트 외에 실제 API가 있어야 합니다.

**개선안:** 
- Option 1: 단일 FastAPI 앱, Background task는 `BackgroundTasks` 또는 별도 프로세스
- Option 2: Worker를 완전히 분리 (FastAPI 없이)

#### 1.4 과도한 추상화와 부족한 실용성

```python
# src/modules/indexing/application/orchestrator.py
class PipelineConstants:
    VIDEO_FILE = "video.mp4"
    AUDIO_FILE = "audio.wav"
    TRANSCRIPTION_FILE = "transcription.json"
    ...
```

이런 상수 클래스는 좋지만, **정작 사용처에서는 하드코딩**도 보입니다:

```python
# src/shared/infrastructure/storage/gcp_video_repository.py:71
object_name = f"projects/{project_id}/videos/{video_id}.mp4"  # ❌ 하드코딩
```

**일관성이 없습니다.** Clean Architecture를 지향한다면서 정작 중요한 곳에서 원칙을 어기고 있습니다.

---

### ⚠️ 중요한 문제들 (Major Issues)

#### 1.5 도메인 모델의 정체성 혼란

```python
# src/modules/indexing/domain/indexing_job.py
@dataclass
class IndexingJob:
    ...
    def model_dump(self) -> Dict:  # ❌ 이게 뭔가요?
        return {...}
```

**문제:**
- `dataclass`인데 `model_dump()` 메서드가 있음
- 이는 **Pydantic 모델**을 흉내내는 것
- 그럼 왜 처음부터 `BaseModel`을 쓰지 않았나요?

**선택의 혼란:**
- Pydantic을 쓸 거면 제대로 쓰세요
- dataclass를 쓸 거면 `asdict()`를 쓰세요
- 두 가지를 섞지 마세요

#### 1.6 MongoDB 연결 관리의 문제

```python
# src/shared/infrastructure/db/mongo.py
_client: AsyncIOMotorClient | None = None

def get_mongo_client() -> AsyncIOMotorClient:
    global _client  # ❌ 글로벌 변수
    if _client is None:
        _client = AsyncIOMotorClient(...)
    return _client
```

**문제:**
1. **글로벌 변수** 사용 - 테스트 시 문제 발생
2. **Thread-safety 없음** - 동시 호출 시 multiple client 생성 가능
3. **Connection pool 관리 부재** - 제대로 닫히는지 불명확

**비판:** 이건 2015년 스타일 코드입니다. 현대 Python에서는 `@lru_cache`나 싱글톤 패턴을 제대로 구현하거나, FastAPI의 dependency injection을 활용해야 합니다.

---

## 🔥 2. FastAPI 사용 평가 (FastAPI Usage Review)

### ❌ 초보 수준의 실수들

#### 2.1 CORS 설정이 너무 관대함

```python
# src/modules/chat/main.py:14-18
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # ❌ 모든 origin 허용
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

**보안 위험:**
- 프로덕션에서 **절대** 하면 안 되는 설정
- CSRF 공격에 취약
- 개발 환경과 프로덕션 환경 구분 없음

**올바른 접근:**
```python
origins = os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "Authorization"],
)
```

#### 2.2 예외 처리의 부재

```python
# src/modules/indexing/api/router.py:34-35
except Exception as e:
    raise HTTPException(status_code=500, detail=str(e))  # ❌
```

**문제:**
1. **모든 예외**를 500으로 처리
2. 내부 에러 메시지를 **그대로 클라이언트에 노출**
3. 로깅 없음
4. Custom Exception Handler 부재

**올바른 접근:**
```python
except ValueError as e:
    logger.warning(f"Invalid input: {e}")
    raise HTTPException(status_code=400, detail="Invalid request")
except FileNotFoundError as e:
    logger.error(f"Resource not found: {e}")
    raise HTTPException(status_code=404, detail="Resource not found")
except Exception as e:
    logger.exception("Unexpected error occurred")
    raise HTTPException(status_code=500, detail="Internal server error")
```

#### 2.3 응답 모델의 불완전한 사용

```python
# src/modules/indexing/api/router.py:37
@router.post("/projects/{project_id}/videos/{video_id}/jobs", status_code=202)
async def create_indexing_job(...):
    ...
    return {"job_id": created_job.id, "status": created_job.status}  # ❌ dict 반환
```

**문제:** `response_model`을 정의하지 않음

**개선:**
```python
class JobCreateResponse(BaseModel):
    job_id: str
    status: IndexingJobStatus

@router.post("...", status_code=202, response_model=JobCreateResponse)
async def create_indexing_job(...) -> JobCreateResponse:
    ...
    return JobCreateResponse(job_id=created_job.id, status=created_job.status)
```

#### 2.4 SSE 구현이 에러 핸들링 부족

```python
# src/modules/chat/api/router.py:34-35
except Exception as e:
    yield f"data: {json.dumps({'type': 'error', 'content': str(e)})}\\n\\n"
```

**문제:**
- 내부 에러를 **그대로 클라이언트에 전송**
- 보안 위험 + 나쁜 UX

---

## 🐍 3. Python 언어 활용 평가 (Python Proficiency)

### ❌ Python 기능을 제대로 활용하지 못함

#### 3.1 Type Hints의 불완전한 사용

**좋은 점:**
```python
def get_video_repository() -> VideoRepositoryPort:  # ✅ 반환 타입 명시
```

**나쁜 점:**
```python
# src/modules/chat/application/service.py:24
async def chat(self, user_input: str, thread_id: str) -> AsyncGenerator[Dict[str, Any], None]:
    ...
    yield {"type": "token", "content": content}  # ❌ Dict[str, Any]는 너무 모호함
```

**개선:**
```python
from typing import TypedDict, Literal

class TokenEvent(TypedDict):
    type: Literal["token"]
    content: str

class ErrorEvent(TypedDict):
    type: Literal["error"]
    content: str

ChatEvent = TokenEvent | ErrorEvent

async def chat(...) -> AsyncGenerator[ChatEvent, None]:
    ...
```

#### 3.2 Enum의 잘못된 사용

```python
# src/modules/indexing/domain/indexing_job.py:7-11
class IndexingJobStatus(str, Enum):
    PENDING = "PENDING"  # ❌ str과 value가 같은데 왜 str을 상속?
    PROCESSING = "PROCESSING"
    DONE = "DONE"
    FAILED = "FAILED"
```

**문제:** `str`을 상속받지 않아도 됩니다. 또는 상속받는다면 다른 value를 사용하세요.

```python
class IndexingJobStatus(str, Enum):
    PENDING = "pending"  # lowercase
    PROCESSING = "processing"
    DONE = "done"
    FAILED = "failed"
```

#### 3.3 Context Manager 미사용

```python
# src/modules/indexing/application/orchestrator.py:76-77
with open(scene_descriptions_path, "w", encoding="utf-8") as f:
    json.dump([asdict(scene) for scene in scenes], f, ensure_ascii=False, indent=2)
```

**좋습니다!** 하지만...

```python
# src/modules/indexing/application/orchestrator.py:122-123
with open(audio_path, "rb") as audio_file:
    transcription = await asyncio.to_thread(self.ai_service.transcribe_audio, audio_file)
```

**문제:** 파일 핸들을 다른 thread로 넘김. 이는 **안전하지 않을 수 있습니다**.

**개선:**
```python
audio_data = await asyncio.to_thread(lambda: Path(audio_path).read_bytes())
transcription = await asyncio.to_thread(self.ai_service.transcribe_audio, audio_data)
```

#### 3.4 중복 코드

```python
# src/modules/chat/application/service.py:56-62
except Exception as e:
    logger.error(f"Error in chat: {e}")
    yield {"type": "error", "content": str(e)}

except Exception as e:  # ❌ 중복된 except 블록!
    logger.error(f"Error in chat: {e}")
    yield {"type": "error", "content": str(e)}
```

**이건 명백한 실수입니다.** 코드 리뷰나 린터를 사용했다면 발견했을 것입니다.

#### 3.5 사용하지 않는 메서드들

```python
# src/modules/chat/application/service.py:64-84
def _extract_thinking(self, raw_content: str) -> str:  # ❌ 사용되지 않음
    ...

def _clean_ai_response(self, raw_content: str) -> str:  # ❌ 사용되지 않음
    ...
```

**Dead code는 삭제하세요.** 나중에 쓸 거라고? Git history에 있습니다.

---

## 🔧 4. 코드 품질 및 유지보수성 (Code Quality & Maintainability)

### ❌ 치명적 문제

#### 4.1 **테스트가 없음**

```bash
tests/
# Empty directory
```

**이건 심각합니다.**

프로덕션 수준의 코드라면:
- Unit tests (각 함수/클래스)
- Integration tests (API 엔드포인트)
- E2E tests (전체 파이프라인)

이 중 **하나도 없습니다**.

**현재 발견된 테스트:**
```python
# src/modules/chat/infrastructure/tools/read_editing_state_tool.test.py
# src/client/extract/pipeline.test.py
```

이것도 `test.py`인데 왜 `tests/` 디렉토리에 없나요?

**비판:** 테스트 없는 코드는 **레거시 코드**입니다. 리팩토링도, 확장도 두렵습니다.

#### 4.2 로깅 전략의 부재

```python
# src/modules/indexing/main.py:15
logging.basicConfig(level=logging.INFO)  # ❌ 너무 단순
```

**문제:**
- Structured logging 없음
- Log rotation 설정 없음
- 환경별 로그 레벨 구분 없음
- Contextual information (request_id, user_id 등) 없음

**개선:**
```python
import structlog

structlog.configure(
    processors=[
        structlog.processors.add_log_level,
        structlog.processors.TimeStamper(fmt="iso"),
        structlog.processors.JSONRenderer()
    ]
)
```

#### 4.3 환경 변수 검증 부재

```python
# src/config/settings.py
class GCPSettings(BaseSettings):
    GCP_PROJECT_ID: Optional[str] = None  # ❌ None 허용
    GOOGLE_APPLICATION_CREDENTIALS: Optional[str] = None
    BUCKET_NAME: str = "attenz"  # ❌ 하드코딩된 기본값
```

**문제:**
- 필수 설정이 없어도 앱이 시작됨
- 런타임에 크래시 발생 가능
- Fail fast 원칙 위반

**개선:**
```python
class GCPSettings(BaseSettings):
    GCP_PROJECT_ID: str  # 필수
    GOOGLE_APPLICATION_CREDENTIALS: str  # 필수
    BUCKET_NAME: str
    
    @validator('BUCKET_NAME')
    def validate_bucket_name(cls, v):
        if not v or len(v) < 3:
            raise ValueError("Invalid bucket name")
        return v
```

---

## 📦 5. 의존성 관리 (Dependency Management)

### ⚠️ 문제점

#### 5.1 requirements.txt의 버전 고정 없음

```text
fastapi  # ❌ 버전 없음
uvicorn
pydantic
...
```

**위험:**
- Reproducible builds 불가능
- 의존성 충돌 가능성
- 프로덕션에서 예상치 못한 버전 설치

**개선:**
```text
fastapi==0.104.1
uvicorn[standard]==0.24.0
pydantic==2.5.0
```

또는 `poetry`, `pip-tools` 사용:
```bash
pip-compile requirements.in -> requirements.txt
```

#### 5.2 pyproject.toml이 비어있음

```toml
# pyproject.toml
[project]
name = "video-edit"
dependencies = []  # ❌ 비어있음
```

**그럼 왜 만들었나요?**

`requirements.txt`와 `pyproject.toml` 중 하나를 선택하세요. 둘 다 있으면서 동기화 안 되는 건 최악입니다.

---

## 🔒 6. 보안 (Security)

### 🚨 긴급

#### 6.1 자격 증명 파일이 레포지토리에 있음

```bash
/Users/minhyeok/Documents/dev/video-edit/gcp-sa-key.json  # ❌❌❌
```

**이건 즉시 해결해야 합니다.**

1. `.gitignore`에 추가 (이미 되어있나요? 확인 필요)
2. Git history에서 제거:
   ```bash
   git filter-branch --force --index-filter \
     "git rm --cached --ignore-unmatch gcp-sa-key.json" \
     --prune-empty --tag-name-filter cat -- --all
   ```
3. GCP에서 해당 Service Account Key **즉시 회전(rotate)**
4. 비밀 관리 서비스 사용 (Google Secret Manager, AWS Secrets Manager 등)

#### 6.2 .env 파일 노출 위험

```python
# .env 파일이 레포지토리에 있는지 확인 필요
```

---

## 📁 7. 프로젝트 구조 (Project Structure)

### 혼란스러운 부분

```
src/
├── client/          # ❓ 이게 뭔가요?
├── modules/
│   ├── chat/
│   └── indexing/
└── shared/
```

**질문:**
- `client/`는 무엇인가요? 
- `client/render/`와 `modules/`의 관계는?
- `client/extract/`는 왜 `modules/indexing/`과 분리되어 있나요?

**명확성 부족** - 새로운 개발자가 어디에 코드를 추가해야 할지 모릅니다.

---

## 💯 8. 점수 평가 (Scoring Breakdown)

| 항목 | 점수 | 총점 | 평가 |
|------|------|------|------|
| 아키텍처 설계 | 12/20 | 20 | Port-Adapter 패턴 미숙, DI 일관성 부족 |
| FastAPI 활용 | 11/20 | 20 | 기본 기능만 사용, 보안/에러처리 미흡 |
| Python 숙련도 | 13/20 | 20 | Type hints 불완전, Dead code 존재 |
| 코드 품질 | 8/20 | 20 | **테스트 없음**, 로깅 부족 |
| 보안 | 6/10 | 10 | 자격증명 노출, CORS 설정 위험 |
| 문서화 | 7/10 | 10 | README는 좋으나 코드 주석 부족 |
| **총점** | **57/100** | **100** | **F 등급** (테스트 때문에 감점) |

**테스트가 있으면 +8점 → 65점 (C+)**

---

## 🎯 9. 우선순위별 개선 사항 (Action Items)

### 🔴 즉시 (Critical)

1. **gcp-sa-key.json 처리**
   - Git history에서 제거
   - GCP에서 키 회전
   - Secret manager 사용

2. **테스트 작성 시작**
   - pytest 설정
   - 최소한 핵심 비즈니스 로직 Unit test

3. **중복 except 블록 제거** (`chat/application/service.py`)

### 🟡 단기 (1-2주)

4. **의존성 버전 고정**
   - requirements.txt에 버전 명시
   - poetry 또는 pip-tools 도입

5. **CORS 설정 수정**
   - 환경별 origin 설정
   - 프로덕션 보안 강화

6. **Type hints 강화**
   - mypy 도입
   - TypedDict, Literal 활용

7. **전역 변수 제거** (`mongo.py`)

### 🟢 중기 (1개월)

8. **DI 전략 통일**
   - 전체 프로젝트에서 하나의 DI 방식 선택

9. **Logging 개선**
   - Structured logging 도입
   - Request ID 추적

10. **Error handling 체계화**
    - Custom exceptions
    - Exception handlers

11. **Port-Adapter 패턴 올바르게 재구현**

---

## 💬 10. 최종 의견 (Final Thoughts)

### 장점 (Strengths)
- ✅ Clean Architecture를 **이해하려는 시도**
- ✅ Port-Adapter 패턴 **도입 의지**
- ✅ README 문서화 양호
- ✅ 비동기 처리 (asyncio) 활용
- ✅ 구조화된 디렉토리

### 단점 (Weaknesses)
- ❌ **테스트 부재** (가장 심각)
- ❌ 아키텍처 원칙 **일관성 부족**
- ❌ FastAPI 기능 **피상적 사용**
- ❌ Python 고급 기능 **미활용**
- ❌ 보안 위험 존재
- ❌ 의존성 관리 미흡

### 종합 평가

**"좋은 의도, 불완전한 실행"**

Clean Architecture를 배우고 적용하려는 노력은 인정하지만, **핵심을 놓쳤습니다**:

1. **테스트 없이는 Clean Architecture가 무의미합니다**
2. **일관성이 더 중요합니다** - 완벽한 추상화보다 일관된 패턴
3. **보안은 선택이 아닙니다** - 자격증명 노출은 용납 불가

이 코드를 프로덕션에 배포하기 전에 최소 **1-2개월의 리팩토링**이 필요합니다.

---

## 📚 11. 추천 학습 자료

1. **Testing in Python**
   - "Test-Driven Development with Python" by Harry Percival
   - pytest 공식 문서

2. **FastAPI Best Practices**
   - https://github.com/zhanymkanov/fastapi-best-practices

3. **Clean Architecture**
   - "Clean Architecture" by Robert C. Martin (다시 읽기)
   - https://github.com/cosmic-python/book (Python Clean Architecture)

4. **Python Type Checking**
   - mypy 공식 문서
   - "Fluent Python" by Luciano Ramalho

---

**리뷰어:** 10년차 시니어 개발자  
**최종 점수:** 57/100 (테스트 없음) → 65/100 (테스트 있다면)  
**등급:** F → C+ (잠재력)  
**추천:** 즉시 리팩토링 시작, 프로덕션 배포 연기
