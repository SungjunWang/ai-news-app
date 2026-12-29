// 카테고리 이름을 slug로 변환 (영문 소문자·숫자·한글은 남기고 나머지는 '-')
export function toSlug(name) {
  return String(name)
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^a-z0-9ㄱ-ㅎㅏ-ㅣ가-힣]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
