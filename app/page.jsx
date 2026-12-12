import Script from "next/script";

export default function HomePage() {
  return (
    <>
      <div id="app" />
      <Script src="/YGX-GROUP/ygx-site.js" strategy="afterInteractive" />
    </>
  );
}
