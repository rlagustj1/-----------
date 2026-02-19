# OneAssist - Project Architecture (프로젝트 아키텍처)

## 1. 프로젝트 개요 (Project Overview)

**OneAssist**는 AI 기반의 리서치 및 리포트 작성 보조 도구입니다. 사용자는 AI의 도움을 받아 자료를 수집하고, 분석하며, 고품질의 리포트를 효율적으로 작성할 수 있습니다. 
Next.js 프레임워크를 기반으로 하며, Prisma를 통해 데이터베이스를 관리하고, OpenAI 및 Wolfram Alpha 등의 외부 AI 서비스를 통합하여 강력한 기능을 제공합니다.

---

## 2. 기술 스택 (Tech Stack)

### Frontend
- **Framework**: `Next.js 16.1.6` (App Router)
- **Language**: JavaScript (ES6+)
- **UI Library**: `React 19`
- **Component System**: 
  - `mdui` (Material Design) - 주요 디자인 시스템
  - `styled-components` - 커스텀 스타일링
  - `lucide-react`, `material-symbols` - 아이콘
- **State Management**: `Zustand` (Global State), Context API (`AppContext`)
- **Editor**: `Lexical` (Facebook Open Source Editor), `react-quill-new`
- **Visualization**: `react-katex` (수식), `reactflow` (노드 그래프)

### Backend
- **Server Runtime**: Next.js Server Actions & API Routes
- **Database**: `MySQL` (via `Prisma ORM`)
- **Authentication**: `NextAuth.js` (Social Login & Session Management)
- **AI Integration**:
  - `OpenAI API` (GPT-4o, etc.)
  - `Google Generative AI` (Gemini)
  - `Ollama` (Local LLM Integration)
- **PDF/Docs**: `jspdf`, `html2canvas`, `pdf-parse`

### DevOps & Tools
- **Package Manager**: `npm`
- **Linting**: `ESLint`
- **Deployment**: Local / Vercel (Potential)

---

## 3. 디렉토리 구조 (Directory Structure)

```
e:\-----------\
├── prisma/                 # 데이터베이스 스키마 및 마이그레이션
│   └── schema.prisma      # DB 모델 정의 (User, Report, Draft, Session 등)
├── public/                 # 정적 리소스 (이미지, 폰트 등)
├── src/
│   ├── actions/            # Server Actions (서버 로직)
│   │   ├── assist.js      # OneAssist 관련 서버 액션
│   │   └── concept.js     # OneConcept 관련 서버 액션
│   ├── app/                # Next.js App Router (페이지 및 라우팅)
│   │   ├── api/           # API Routes (Legacy & Specific Endpoints)
│   │   ├── login/         # 로그인 페이지
│   │   ├── oneassist/     # OneAssist 기능 페이지 (Assignment, Wolfram 등)
│   │   ├── onereport/     # OneReport (리포트 작성) 페이지
│   │   ├── oneconcept/    # OneConcept (학습 개념) 페이지
│   │   ├── layout.js      # Root Layout (Providers, Navigation)
│   │   └── page.js        # 메인 랜딩 페이지
│   ├── components/         # 재사용 가능한 UI 컴포넌트
│   │   ├── assist/        # OneAssist 전용 컴포넌트
│   │   ├── common/        # 공통 컴포넌트 (Navigation, Header, Card 등)
│   │   ├── concept/       # OneConcept 전용 컴포넌트
│   │   ├── editor/        # Lexical 에디터 관련 컴포넌트
│   │   ├── provider/      # Context Providers (Auth, Theme, AppContext)
│   │   └── styles/        # 전역 스타일 및 테마 설정
│   ├── lib/                # 유틸리티 및 설정 파일
│   │   ├── openai.js      # OpenAI 클라이언트 설정
│   │   ├── prisma.js      # Prisma 클라이언트 인스턴스
│   │   ├── authOptions.js # NextAuth 설정
│   │   └── registry.js    # Styled-components SSR 설정
│   └── store/              # 상태 관리 (Zustand 등)
├── .env                    # 환경 변수 (API Keys, DB URL)
└── package.json            # 의존성 및 스크립트
```

---

## 4. 시스템 아키텍처 (System Architecture)

```mermaid
graph TD
    User((User)) --> Frontend[Next.js Frontend\n(React, MDUI)]
    
    subgraph "Client Side"
        Frontend --> AuthState[Auth Context\n(NextAuth)]
        Frontend --> AppState[App Context\n(Zustand)]
        Frontend --> UI[UI Components\n(Navigation, Editor, Chat)]
    end

    subgraph "Server Side (Next.js)"
        UI -- "Server Actions\n(src/actions)" --> ServerActions[Direct DB/API Calls]
        UI -- "API Routes\n(src/app/api)" --> APIRoutes[REST Endpoints]
        
        ServerActions --> AuthLogic[Auth Check]
        APIRoutes --> AuthLogic
        
        AuthLogic --> Prisma[Prisma ORM]
        ServerActions --> AI_Service[AI Integration Layer\n(OpenAI, Gemini, Ollama)]
    end

    subgraph "Database"
        Prisma -- "Query/Mutation" --> MySQL[(MySQL Database)]
    end

    subgraph "External Services"
        AI_Service -- "API Request" --> OpenAI[OpenAI API]
        AI_Service -- "API Request" --> GoogleAI[Google Gemini]
        AI_Service -- "Local Request" --> Ollama[Local Ollama]
        AI_Service -- "API Request" --> Wolfram[Wolfram Alpha]
    end

    MySQL --> Users[User Data]
    MySQL --> Reports[Reports & Drafts]
    MySQL --> Sessions[Auth Sessions]
```

---

## 5. 핵심 모듈 상세 (Key Modules)

### 1. 인증 (Authentication)
- `NextAuth.js`를 사용하여 구현되었습니다.
- **Provider**: Google, GitHub 등 소셜 로그인 지원 (설정 가능).
- **Database Strategy**: Prisma Adapter를 통해 MySQL에 세션 및 사용자 정보를 저장합니다.
- **Middleware**: 보호된 라우트에 대한 접근 제어를 수행합니다.

### 2. 데이터베이스 (Database)
- **ORM**: Prisma를 사용하여 선언적이고 타입 안전한 DB 접근을 보장합니다.
- **Schema**:
  - `User`: 사용자 정보 및 설정.
  - `Report`: 작성된 리포트 원본 데이터.
  - `Draft`: 리포트 작성을 위한 초안 데이터.
  - `DraftOutlineItem`: 초안의 각 섹션별 내용.
  - `Account`, `Session`: NextAuth 인증 관련 테이블.

### 3. AI 통합 (AI Integration)
- **Unified Interface**: `src/lib/openai.js` 등을 통해 여러 AI 모델(OpenAI, Gemini)에 대한 접근을 추상화합니다.
- **Features**:
  - **Chat**: 챗봇 형태의 질의응답.
  - **Summarization**: 논문 및 텍스트 요약.
  - **Concept Explanation**: 복잡한 개념 설명.
  - **Problem Solving**: Wolfram Alpha 연동을 통한 수학/과학 문제 해결.

### 4. 에디터 (Editor)
- **Lexical**: 메인 리포트 작성 에디터로 사용됩니다.
  - 확장성이 뛰어나며, Rich Text, Markdown, 수식(`LatexRenderer`) 등을 지원합니다.
  - 커스텀 노드(Node) 및 플러그인을 통해 기능을 확장할 수 있습니다.

---

## 6. 주요 기능 (Key Features)

### A. OneReport (리포트 작성)
- **AI Draft Generation**: 주제만 입력하면 AI가 초안(Outline)을 생성합니다.
- **Interactive Editing**: Lexical 에디터를 통해 텍스트, 이미지, 수식을 편집합니다.
- **PDF Export**: 작성된 리포트를 PDF 포맷으로 내보냅니다.

### B. OneAssist (AI 보조 도구)
- **Assignment Helper**: 과제 수행을 돕는 가이드 및 자료 제공.
- **Wolfram Solver**: 복잡한 연산 및 데이터 조회.
- **Paper Summarizer**: 학술 논문 PDF를 업로드하여 요약 및 분석.
- **Desmos Grapher**: 그래프 시각화 도구 연동.

### C. OneConcept (개념 학습)
- 학습 중 모르는 개념에 대해 AI가 심층적으로 설명해주고, 연관 개념을 추천합니다.
- 시각 자료 및 예시를 통해 이해를 돕습니다.
