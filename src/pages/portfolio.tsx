import { FC } from 'react'
import styled from '@emotion/styled'
import { graphql } from 'gatsby'
import Template from 'components/Common/Template'

type PortfolioPageProps = {
  data: {
    site: {
      siteMetadata: {
        title: string
        description: string
        siteUrl: string
      }
    }
  }
}

type Highlight = {
  title: string
  problem: string
  solution: string
  result: string
}

type Project = {
  name: string
  // static/portfolio/{image}-cover.jpg, {image}-architecture.svg
  image: string
  architectureCaption?: string
  summary: string
  period: string
  role: string
  overview: string
  stack: string[]
  metrics: string[]
  highlights: Highlight[]
}

const PROJECTS: Project[] = [
  {
    name: 'IGotTicket',
    image: 'igotticket',
    summary: '콘서트 예매 대기열과 봇을 활용한 모의 예매',
    period: '2026.05 ~',
    role: '1인 프로젝트, 백엔드, 프론트엔드, 인프라, 테스트',
    overview:
      '여러 예매처의 콘서트 일정을 모아 보여주고, 자체 예매에서는 대기 순번을 실시간으로 안내합니다. 개인 실전 모드에서는 예매 시작 시각에 맞춰 대기열에 진입한 뒤 봇과 좌석을 두고 경쟁합니다. 보안문자를 입력하거나 원하는 좌석을 놓쳤을 때 다른 자리를 찾는 연습도 따로 할 수 있습니다.',
    stack: [
      'Java',
      'Spring Boot',
      'Spring Data JPA',
      'Redis',
      'PostgreSQL',
      'React',
      'Flyway',
      'GKE',
      'Terraform',
      'Helm',
      'Argo CD',
    ],
    metrics: [
      '단일 좌석 100 VU 경쟁 시 전체 HTTP p95 50.55초 → 308.89ms',
      'Hikari 커넥션 대기 23~27 → 0',
      '입장 처리 Redis 호출 7회 → 1회 (후보 5명 기준)',
    ],
    highlights: [
      {
        title: '대기자마다 반복하던 Redis 호출을 공연별 배치 처리로 통합',
        problem:
          '스케줄러가 후보 목록을 읽은 뒤 후보를 READY로 바꿀 때마다 Lua 스크립트를 다시 호출해, 입장 인원만큼 Redis 호출이 늘었습니다.',
        solution:
          '정원 확인부터 입장 허용까지 하나의 Lua 스크립트로 묶어 Spring이 공연별로 한 번만 호출하도록 바꿨습니다. 순번 조회도 상태와 순번을 함께 읽게 했습니다.',
        result:
          '후보 5명 기준 호출이 7회에서 1회로 줄었고, 조회 도중 입장이 허용될 때 나던 HTTP 500을 막았습니다.',
      },
      {
        title: '동일 좌석 예매에서 DB 트랜잭션 진입 줄이기',
        problem:
          '한 좌석에 100명이 동시에 요청하자 모든 요청이 트랜잭션을 열고 PESSIMISTIC_WRITE 락을 기다리며 커넥션 10개를 모두 점유했습니다.',
        solution:
          '예매 저장을 별도 빈으로 분리해 Redis 선점을 트랜잭션 밖으로 옮겼습니다. 선점에 실패하면 409로 끝내고, 성공한 요청만 트랜잭션을 시작합니다.',
        result:
          '성공 예매는 그대로 1건이면서 전체 p95가 50.55초에서 308.89ms로, 커넥션 대기는 0건으로 줄었습니다.',
      },
      {
        title: '서로 다른 좌석 예매에서 발생한 Lost Update',
        problem:
          '같은 공연의 다른 좌석을 동시에 예매하면 6석이 팔려도 잔여 수량은 2만 줄었습니다. 여러 트랜잭션이 같은 공연 행의 수량을 읽고 덮어썼기 때문입니다.',
        solution:
          '엔티티에서 계산한 값을 저장하던 코드를 조건부 UPDATE(available_seats - 1)로 바꾸고, 마지막 한 석이면 같은 쿼리에서 SOLD_OUT으로 전환했습니다.',
        result:
          '1,000 VU로 2분간 시험해 6석 판매 시 잔여 수량도 6 → 0으로 정확히 줄었습니다.',
      },
      {
        title: '동시 제출에도 챌린지 보상을 하루 300P로 제한',
        problem:
          '오늘 받은 포인트가 290P일 때 두 요청이 동시에 잔여 한도를 조회하면 각각 10P씩 지급할 수 있습니다.',
        solution:
          '같은 사용자의 당일 지급액 조회와 원장 기록을 DB 트랜잭션에서 순서대로 처리했습니다. 같은 결과를 다시 제출해도 보상이 한 번만 기록되도록 원장에 고유 키를 뒀습니다.',
        result:
          '동시 제출 테스트에서 사용자별 하루 지급액이 300P를 넘지 않는 것을 확인했습니다.',
      },
      {
        title: 'GKE 배포에서 DB 변경 승인과 실패 복구를 분리',
        problem:
          'DB 변경이 포함된 배포를 일괄 차단해, 검토를 마친 Flyway 마이그레이션도 테스트 환경에 반영할 수 없었습니다.',
        solution:
          '배포 컨트롤러가 변경 전후의 마이그레이션 식별값, 커밋, 두 DB의 백업 체크섬을 승인 기록과 대조하도록 했습니다. 실패하면 이전 이미지로 돌아가고 DB 복원 여부는 별도로 판단합니다.',
        result:
          'GKE 테스트 배포에서 V8이 테이블 권한 문제로 실패하자 이미지가 자동으로 복구됐습니다. 권한을 조정한 뒤 V14까지 적용하고 테이블 접근 권한을 원래대로 복구했습니다.',
      },
      {
        title: '대기열 SSE 연결 만료 시 JSON 오류 응답 차단',
        problem:
          '범용 예외 핸들러가 SSE timeout을 일반 API 오류처럼 처리해, 이미 열린 text/event-stream 응답에 JSON을 쓰려다 HttpMessageNotWritableException이 발생했습니다.',
        solution:
          'AsyncRequestTimeoutException 전용 핸들러를 두고 onTimeout에서는 연결 등록만 해제해 스트림 종료를 서블릿 컨테이너에 맡겼습니다.',
        result:
          '만료된 SSE 응답에 JSON을 다시 쓰며 나던 직렬화 예외를 없앴습니다.',
      },
    ],
  },
  {
    name: 'Hops',
    image: 'hops',
    summary: '사내 IT 문의와 티켓 접수 에이전트',
    period: '2026.10 ~ 2026.11',
    role: '4인 팀, PM, 프론트엔드, Inquiry Agent',
    overview:
      '임직원이 사내 IT 문제를 채팅으로 접수하고 처리 상태를 확인하는 서비스입니다. 오류 화면을 첨부하면 에이전트가 추가 질문으로 증상을 정리해 담당자에게 티켓을 배정하고, 담당자는 유사한 과거 해결 사례를 참고해 처리합니다.',
    stack: [
      'Spring Boot',
      'FastAPI',
      'LangGraph',
      'Tesseract OCR',
      'PostgreSQL',
      'Docker Compose',
      'AWS EC2',
    ],
    metrics: [],
    highlights: [
      {
        title: '티켓 생성 응답이 끊기면 기존 요청부터 조회',
        problem:
          'Spring이 티켓을 저장한 직후 응답만 유실되면 에이전트는 저장 여부를 알 수 없어 같은 문의로 티켓을 두 번 만들 수 있었습니다.',
        solution:
          '응답을 받지 못하면 같은 problemRef로 저장 결과를 먼저 조회하고, STORED면 기존 티켓을 씁니다. NOT_CREATED여도 미확정 쓰기 해소, 재시도 허용, 호출 예산이 모두 남았을 때만 재시도합니다.',
        result: '저장 여부가 불확실한 상황에서 중복 티켓 생성을 막았습니다.',
      },
      {
        title: '첨부 화면에서 개인정보가 감지된 행을 가려 전달',
        problem:
          '오류 화면을 첨부하면 같은 이미지에 담긴 이메일이나 전화번호까지 담당자에게 노출될 수 있었습니다.',
        solution:
          'OCR 단어를 행별로 묶고 공백을 유지한 문자열과 제거한 문자열을 모두 검사해, 개인정보가 감지된 행 전체의 경계를 계산해 가렸습니다. 파일을 읽기 전과 반환 직전에 티켓 접근 권한을 두 번 검사합니다.',
        result:
          '개인정보는 가리고 다른 행의 오류 메시지는 담당자가 그대로 읽을 수 있습니다.',
      },
      {
        title: '문의 채팅에 오류 화면 첨부와 재전송 처리',
        problem:
          '이미지 여러 장 중 일부 업로드가 실패하면 재전송 시 이미 저장된 파일까지 다시 올리게 됐습니다.',
        solution:
          '업로드에 성공한 이미지 초안에 attachmentId를 보관하고, 전송 시 ID가 없는 파일만 올렸습니다. Spring은 소유자와 용도를 확인한 뒤 메시지 저장 트랜잭션 안에서 첨부를 연결합니다.',
        result:
          '재전송 시 저장된 이미지는 기존 ID를 재사용하고, 담당자는 티켓에서 첨부를 확인합니다.',
      },
    ],
  },
  {
    name: 'TrackSync',
    image: 'tracksync',
    architectureCaption: 'AWS 배포 설계안 (로컬 시연 환경과 별도)',
    summary: '노래 방송 다시보기의 곡별 타임스탬프 생성',
    period: '2026.08 ~ 2026.12',
    role: '개인 프로젝트, 영상/오디오 처리, 모델 평가',
    overview:
      '긴 노래 방송 다시보기에서 가창 구간을 찾아 곡별 타임라인을 만드는 서비스입니다. 영상 파일이나 유튜브 링크를 등록하면 검출된 구간을 파형으로 확인하고 다시 들을 수 있습니다. 곡명을 편집한 뒤 타임스탬프를 유튜브 댓글 형식으로 복사하거나 링크로 공유할 수 있습니다.',
    stack: [
      'Python',
      'FastAPI',
      'SQLAlchemy',
      'FFmpeg',
      'ffprobe',
      'PANNs CNN14',
      'CLEWS',
      'MLflow',
    ],
    metrics: ['작업 20개 목록 조회 DB 호출 42회 → 4회 (약 90% 감소)'],
    highlights: [
      {
        title: '곡 인식 평가를 바탕으로 사용자가 곡명을 확정하도록 설계',
        problem:
          '카탈로그에 없는 노래나 말소리에 잘못된 곡명이 붙을 수 있어 자동 입력을 적용해도 되는지 검증했습니다.',
        solution:
          '408곡의 참조 음원과 판정 기준을 고정하고 새 방송에서 뽑은 20초 구간 8개를 평가했습니다. 모델 예측을 보지 않고 정답을 먼저 기록한 뒤 결과를 비교했습니다.',
        result:
          '목록에 있는 2곡은 맞혔고 목록 밖 4곡과 말소리 2건은 제외했습니다. 곡명을 채운 사례가 2건뿐이라 목표 정밀도 95%를 입증하기 어려웠습니다. 로컬 추천 모드에서는 CLEWS가 최대 3곡을 제시하고 사용자가 선택해야 곡명을 저장합니다.',
      },
      {
        title: '서버 재시작 후 미완료 오디오 chunk만 재처리',
        problem:
          '분석 중 서버가 종료되면 작업이 processing으로 남아 어느 구간부터 재개해야 할지 알 수 없었습니다.',
        solution:
          'chunk별 상태를 저장하고 재시작 시 미완료 chunk만 pending으로 되돌렸습니다. startup hook은 복구 대상 선별만 하고, 실제 복구는 별도 스레드에서 처리합니다.',
        result:
          '복구 중에도 새 요청을 받고, 완료된 구간의 모델 추론을 반복하지 않습니다.',
      },
      {
        title: '긴 영상 업로드와 chunk 경계를 넘는 가창 구간 병합',
        problem:
          '파일 전체를 한 번에 읽으면 메모리가 파일 크기에 비례해 늘었고, 10분 분할 경계를 넘는 노래는 두 곡으로 나뉘어 검출됐습니다.',
        solution:
          '업로드를 1 MiB씩 임시 파일에 쓰고 완료된 파일만 최종 경로로 옮겼습니다. FFmpeg 분할 시 끝을 최대 15초 연장하고, 원본 시각으로 변환한 뒤 간격 10초 이하 구간을 병합했습니다.',
        result:
          '분석 워커에는 완성된 파일만 전달되고, 경계에 걸친 노래도 한 곡으로 저장됩니다.',
      },
      {
        title: '작업 목록의 진행률을 한 번에 집계',
        problem:
          '목록의 진행률과 곡 수를 작업마다 따로 조회해 작업 수에 비례해 DB 호출이 늘었습니다.',
        solution:
          '표시할 작업 ID를 모아 chunk 진행률과 곡 수를 각각 한 번씩 GROUP BY로 집계했습니다.',
        result: '작업 20개 기준 DB 조회가 42회에서 4회로 줄었습니다.',
      },
    ],
  },
  {
    name: 'Pick-px',
    image: 'pickpx',
    summary: '함께 그리는 실시간 픽셀 캔버스',
    period: '2025.06 ~ 2025.07',
    role: '5인 팀 (크래프톤 정글), 팀장, 인프라 및 DevOps',
    overview:
      '여러 사람이 같은 캔버스에 한 칸씩 색을 채워 그림을 완성하는 실시간 픽셀 드로잉 서비스입니다. 그룹 채팅으로 위치와 색을 의논하고, 다른 사람이 찍은 픽셀을 같은 화면에서 바로 확인할 수 있습니다.',
    stack: [
      'Node.js',
      'Socket.IO',
      'BullMQ',
      'Redis',
      'AWS EKS',
      'ALB',
      'GitHub Actions',
      'ECR',
    ],
    metrics: [
      '약 100명 동시 접속',
      'API HPA 3~10 Pod',
      '4주 계획을 3주에 완료',
    ],
    highlights: [
      {
        title: 'Socket.IO 연결을 시작한 Pod로 upgrade 요청 전달',
        problem:
          'WebSocket upgrade 요청이 최초 polling을 처리한 Pod와 다른 Pod에 도착하면, 세션이 없어 연결을 이어갈 수 없었습니다.',
        solution:
          'Ingress의 /socket.io 경로에 ALB 쿠키 기반 stickiness를 적용했습니다.',
        result:
          '후속 upgrade 요청도 세션을 만든 Pod로 전달돼 기존 연결을 이어갑니다.',
      },
      {
        title: '실시간 요청과 픽셀 이력 작업을 독립적으로 확장',
        problem:
          '부하 시험 중 픽셀 이력 워커가 Node.js heap 부족으로 종료됐지만, API와 같은 EC2 자원을 공유해 워커 메모리만 늘리기 어려웠습니다.',
        solution:
          'EKS에서 API와 워커를 별도 Deployment로 분리했습니다. API는 작업을 BullMQ에 넣고, 워커는 전용 명령으로 큐를 소비합니다.',
        result:
          '트래픽이 늘면 API replica만, 이력 처리에 메모리가 필요하면 워커 리소스만 조정할 수 있습니다.',
      },
    ],
  },
]

const Wrapper = styled.div`
  max-width: 720px;
  margin: 60px auto 80px;
  padding: 0 24px;

  @media (max-width: 768px) {
    margin-top: 40px;
    padding: 0 16px;
  }
`

const PageTitle = styled.h1`
  font-size: 32px;
  font-weight: 800;
  color: var(--color-text-primary);
  margin-bottom: 8px;
  letter-spacing: -0.5px;
`

const PageSubtitle = styled.p`
  font-size: 16px;
  color: var(--color-text-muted);
  margin-bottom: 48px;
  line-height: 1.6;
`

const ProjectSection = styled.section`
  padding-bottom: 48px;
  margin-bottom: 48px;
  border-bottom: 1px solid var(--color-border);

  &:last-of-type {
    border-bottom: none;
  }
`

const ProjectName = styled.h2`
  font-size: 26px;
  font-weight: 800;
  color: var(--color-text-primary);
`

const ProjectSummary = styled.p`
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-secondary);
  margin-top: 4px;
`

const Meta = styled.p`
  font-size: 13px;
  color: var(--color-text-subtle);
  margin: 8px 0 20px;
`

const Body = styled.p`
  font-size: 15px;
  color: var(--color-text-body);
  line-height: 1.75;
`

const TagRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 16px 0;
`

const Tag = styled.span`
  font-size: 13px;
  font-weight: 500;
  color: var(--color-accent-text);
  background: var(--color-accent-bg);
  padding: 4px 12px;
  border-radius: 9999px;
`

const Cover = styled.img`
  display: block;
  width: 100%;
  aspect-ratio: 16 / 9;
  object-fit: cover;
  border-radius: 12px;
  margin-bottom: 24px;
`

// 아키텍처 SVG는 배경이 투명하고 글자가 어두워서 다크 모드에서도 흰 바탕에 둔다
const Architecture = styled.figure`
  margin: 0 0 24px;

  figcaption {
    font-size: 14px;
    font-weight: 700;
    color: var(--color-text-primary);
    margin-bottom: 8px;
  }

  img {
    display: block;
    width: 100%;
    padding: 12px;
    border-radius: 12px;
    background: #fff;
    border: 1px solid var(--color-border);
  }
`

const Metrics = styled.ul`
  margin: 0 0 24px;
  padding: 16px 20px;
  list-style: none;
  border-radius: 12px;
  background: var(--color-bg-secondary);

  li {
    font-size: 14px;
    font-weight: 600;
    color: var(--color-text-primary);
    line-height: 1.8;
  }

  li::before {
    content: '▸ ';
    color: var(--color-accent);
  }
`

const HighlightCard = styled.article`
  margin-top: 16px;
  padding: 20px;
  border: 1px solid var(--color-border);
  border-radius: 12px;
`

const HighlightTitle = styled.h3`
  font-size: 17px;
  font-weight: 700;
  color: var(--color-text-primary);
  margin-bottom: 12px;
`

const Row = styled.div`
  display: flex;
  gap: 12px;
  margin-top: 8px;
  font-size: 14px;
  line-height: 1.7;
  color: var(--color-text-body);

  b {
    flex-shrink: 0;
    width: 36px;
    color: var(--color-accent);
  }
`

const PortfolioPage: FC<PortfolioPageProps> = ({
  data: {
    site: {
      siteMetadata: { title, description, siteUrl },
    },
  },
}) => {
  return (
    <Template
      title={`Portfolio | ${title}`}
      description={description}
      url={`${siteUrl}/portfolio`}
      image=""
    >
      <Wrapper>
        <PageTitle>Portfolio</PageTitle>
        <PageSubtitle>
          백엔드와 인프라를 중심으로, 직접 부딪힌 문제와 해결 과정을
          정리했습니다.
        </PageSubtitle>
        {PROJECTS.map(project => (
          <ProjectSection key={project.name}>
            <Cover
              src={`/portfolio/${project.image}-cover.jpg`}
              alt={`${project.name} 프로젝트 커버`}
              loading="lazy"
            />
            <ProjectName>{project.name}</ProjectName>
            <ProjectSummary>{project.summary}</ProjectSummary>
            <Meta>
              {project.period}, {project.role}
            </Meta>
            <Body>{project.overview}</Body>
            <TagRow>
              {project.stack.map(tech => (
                <Tag key={tech}>{tech}</Tag>
              ))}
            </TagRow>
            <Architecture>
              <figcaption>
                {project.architectureCaption ?? '서비스 아키텍처'}
              </figcaption>
              <img
                src={`/portfolio/${project.image}-architecture.svg`}
                alt={`${project.name} 프로젝트 아키텍처`}
                loading="lazy"
              />
            </Architecture>
            {project.metrics.length > 0 && (
              <Metrics>
                {project.metrics.map(metric => (
                  <li key={metric}>{metric}</li>
                ))}
              </Metrics>
            )}
            {project.highlights.map(h => (
              <HighlightCard key={h.title}>
                <HighlightTitle>{h.title}</HighlightTitle>
                <Row>
                  <b>문제</b>
                  <span>{h.problem}</span>
                </Row>
                <Row>
                  <b>해결</b>
                  <span>{h.solution}</span>
                </Row>
                <Row>
                  <b>결과</b>
                  <span>{h.result}</span>
                </Row>
              </HighlightCard>
            ))}
          </ProjectSection>
        ))}
      </Wrapper>
    </Template>
  )
}

export default PortfolioPage

export const query = graphql`
  {
    site {
      siteMetadata {
        title
        description
        siteUrl
      }
    }
  }
`
