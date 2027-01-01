# TableTrace

PDF 안의 표를 브라우저에서 CSV로 바꾸고, 각 칸이 원본 페이지의 어디에서 왔는지 바로 확인할 수 있는 도구입니다.

파일은 내 컴퓨터 밖으로 나가지 않습니다. 업로드, 회원가입, 서버가 없습니다.

![왼쪽은 PDF 페이지와 표 영역·열 구분선, 오른쪽은 추출된 표](docs/screenshot.png)

[English](README.md) · [소개 글 (네이버 블로그)](https://blog.naver.com/developer_daily/224533642209)

## 이런 경우에 씁니다

- 매달 받는 거래 내역서, 정산서, 통계 보고서 PDF에서 표만 엑셀로 옮겨야 할 때
- 개인 정보가 담긴 PDF를 온라인 변환 사이트에 올리기 꺼려질 때
- 변환 결과에서 글자가 다른 칸으로 밀려 들어간 걸 나중에야 발견해 본 적이 있을 때

## 사용법

**온라인:** https://hyunjincho01.github.io/tabletrace/ (사이트 공개 후 이용 가능)

1. **Open PDFs**를 눌러 같은 양식의 PDF를 하나 이상 엽니다. 처음이라면 **try a sample statement**로 예시 파일을 열어 보세요.
2. 페이지마다 표를 자동으로 찾고, 제목·주소·쪽 번호는 뺍니다. 영역이 틀렸다면 표 주변을 직접 드래그하세요.
3. 구분선이 틀렸다면 고칩니다. 클릭하면 추가, 드래그하면 이동, 더블클릭하면 삭제됩니다.
4. 노란색으로 표시된 칸을 눌러 원본과 맞는지 확인합니다.
5. **Download CSV**를 누르면 연 파일의 모든 페이지가 CSV 하나로 합쳐집니다.

내보내기 옵션:

- **First row is a header**: 다음 페이지마다 반복되는 머리글 행을 지웁니다.
- **Join wrapped lines to the row above**: 칸이 적은 줄바꿈 행을 바로 위 행의 같은 열에 이어 붙입니다. 소계처럼 칸이 적은 행도 합쳐지며, 끄면 따로 남습니다. 같은 페이지 안에서만 합칩니다. (기본으로 켜져 있음)
- **Leave out total rows**: 첫 번째로 채워진 칸이 Total, Subtotal, VAT, Tax 또는 합계, 소계, 총계, 부가세로 시작하는 행을 미리보기와 내보내기에서 뺍니다. 각 페이지의 첫 행은 머리글일 수 있어 항상 남깁니다. "Total cost of item" 같은 행도 빠질 수 있으니 미리보기로 확인하세요. (기본으로 꺼져 있음)
- **Add file name and page number columns**: 여러 파일을 합칠 때 출처 열을 붙입니다.
- **Make it open correctly in Excel**: 엑셀에서 한글이 깨지지 않게 합니다. (기본으로 켜져 있음)

같은 양식의 PDF를 다음에 또 받는다면 **Save layout**으로 표 영역과 구분선을 저장해 두었다가 **Load layout**으로 불러오세요.

## 직접 실행하기

[Node.js](https://nodejs.org/) 22.13 이상이 필요합니다.

```sh
git clone https://github.com/hyunjincho01/tabletrace.git
cd tabletrace
npm install
npm run dev
```

터미널에 나오는 주소(보통 http://localhost:5173)를 브라우저에서 엽니다.

- 테스트: `npm test`
- 브라우저 테스트: `npx playwright install chromium` 후 `npm run test:e2e`
- 예시 PDF 더 만들기: `npm run examples` (`examples/` 폴더에 생성)
- 배포용 빌드: `npm run build` (`dist/` 폴더를 정적 호스팅에 올리면 됩니다)

## 아직 안 되는 것

- 스캔한 PDF(이미지)는 읽지 못합니다. 글자가 없는 페이지는 화면에서 알려 줍니다.
- 한 번에 표 영역 하나만 지정할 수 있습니다.
- 여러 칸에 걸친 병합 셀은 다시 합치지 않고, 두 줄짜리 머리글은 두 행으로 나옵니다.
- 옆으로 돌아간(회전된) 표는 지원하지 않습니다.
- 열 사이 간격이 아주 좁으면 자동으로 못 나눌 수 있습니다. 클릭해서 구분선을 추가하세요.
- 암호가 걸린 PDF는 먼저 암호를 해제해야 합니다.
- 표 영역 지정과 구분선 이동은 마우스(트랙패드)가 필요합니다.
- 데스크톱 화면 기준이며, 브라우저 언어가 한국어이면 화면 문구가 한국어로, 아니면 영어로 나옵니다.

`=`, `+`, `-`, `@`로 시작하는 글자(숫자 제외)는 엑셀에서 수식으로 실행되지 않도록 앞에 `'`를 붙여 내보냅니다.

## 라이선스

MIT. PDF.js(Apache-2.0)를 사용합니다.
