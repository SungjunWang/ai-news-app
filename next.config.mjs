/** @type {import('next').NextConfig} */
const nextConfig = {
  // 같은 Wi-Fi의 휴대폰에서 개발 서버(http://<PC IP>:3000)에 접속할 수 있도록 허용
  // PC의 IP가 바뀌면 이 값도 함께 수정할 것
  allowedDevOrigins: ['192.168.123.102'],
};

export default nextConfig;
