import { inspectLink } from "./safety";

const allow = [
  "https://www.google.com",
  "https://www.microsoft.com",
  "https://www.bing.com",
  "https://zoom.us",
  "https://www.youtube.com",
];

function expect(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg);
}

expect(inspectLink("https://wavebrowser.com/setup", allow).verdict === "block", "wave host");
expect(inspectLink("https://cdn.example.com/WaveBrowser.exe", allow).verdict === "block", "wave exe");
expect(inspectLink("https://paypa1.com/login", allow).verdict === "block", "paypal lookalike");
expect(inspectLink("https://microsoft-account-secure.xyz", allow).verdict === "block", "ms lookalike");
expect(inspectLink("http://192.168.1.9/login", allow).verdict === "block", "ip");
expect(inspectLink("https://www.google.com/search", allow).verdict === "safe", "allowlist");
expect(inspectLink("https://www.amazon.co.uk", allow).verdict === "caution", "amazon uk not fake");
expect(inspectLink("javascript:alert(1)", allow).verdict === "block", "js url");
expect(inspectLink("https://maps.google.com/", allow).verdict === "safe", "true google subdomain");
expect(inspectLink("https://evilbing.com/", allow).verdict !== "safe", "evilbing is not bing");
expect(inspectLink("https://securezoom.us/", allow).verdict !== "safe", "securezoom is not zoom");
expect(inspectLink("https://notyoutube.com/", allow).verdict !== "safe", "notyoutube is not youtube");
expect(inspectLink("https://bing.com.evil.example/", allow).verdict !== "safe", "suffix after trusted host");

console.log("safety checks passed");
