// "server-only" 패키지는 Next.js 번들러(webpack/turbopack)가 클라이언트 번들에서만 throw하도록
// package.json의 "browser" 필드로 가로채는 방식으로 동작한다. vitest(Node)는 이 리매핑을 하지 않아
// 그냥 import하면 항상 throw하므로, 테스트 환경에서만 빈 모듈로 치환한다 (vitest.config.ts 참고).
export {};
