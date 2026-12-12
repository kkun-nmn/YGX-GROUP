import Script from "next/script";

export default function SitePage({ route = "home" }) {
  return (
    <>
      <div id="app" data-route={route} />
      <Script src="/YGX-GROUP/ygx-site.js" strategy="afterInteractive" />
    </>
  );
}
