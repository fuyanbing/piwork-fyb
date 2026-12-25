import asm from "pyodide/pyodide.asm.js?raw";
import loader from "pyodide/pyodide.js?raw";
import lock from "pyodide/pyodide-lock.json?raw";
import stdlibUrl from "pyodide/python_stdlib.zip?url";
import wasmUrl from "pyodide/pyodide.asm.wasm?url";
import runner from "./runner.js?raw";
import { t } from "../i18n";

const indexURL = "https://cdn.jsdelivr.net/pyodide/v0.27.7/full/";
// A blob worker created by the app itself would share its origin, including API access.
// Only fixed bootstrap code goes into the opaque frame. User code is a message.
const bootstrap = `<!doctype html>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval' blob:; worker-src blob:; connect-src ${indexURL}">
<script>
onmessage=({source,data,ports})=>{
 if(source!==parent||!ports.length)return
 onmessage=null
 const port=ports[0]
 try{
 const worker=new Worker(URL.createObjectURL(new Blob([data.engine],{type:"text/javascript"})))
 worker.onmessage=e=>port.postMessage(e.data)
 worker.onerror=e=>port.postMessage({type:"error",text:e.message})
 worker.postMessage(data.input,[data.input.wasm,data.input.zip])
 }catch(e){port.postMessage({type:"error",text:String(e)})}
}
</script>`;
export type Output = { type: "stdout" | "stderr" | "image"; text: string };
export async function runPython(
  code: string,
  output: (event: Output) => void,
  signal: AbortSignal,
) {
  const [wasm, zip] = await Promise.all(
    [wasmUrl, stdlibUrl].map(async (url) => {
      const res = await fetch(url, { signal });
      if (!res.ok) throw Error(t("editor.loadFailed"));
      return res.arrayBuffer();
    }),
  );
  signal.throwIfAborted();
  const frame = document.createElement("iframe");
  const { port1, port2 } = new MessageChannel();
  frame.hidden = true;
  frame.sandbox.add("allow-scripts");
  frame.srcdoc = bootstrap;
  let lines = 0,
    size = 0;
  try {
    await new Promise<void>((resolve, reject) => {
      signal.addEventListener("abort", () => reject(signal.reason), {
        once: true,
      });
      port1.onmessage = ({ data }) => {
        if (data?.type === "done") return resolve();
        if (data?.type === "limit") return reject(Error(t("editor.limit")));
        if (data?.type === "error")
          return reject(Error(String(data.text).slice(0, 8192)));
        if (
          typeof data?.text !== "string" ||
          !["stdout", "stderr", "image"].includes(data.type)
        )
          return;
        if (
          data.type === "image" &&
          !data.text.startsWith("data:image/png;base64,")
        )
          return;
        size += data.text.length;
        if (++lines > 2000 || size > 8 * 1024 * 1024)
          return reject(Error(t("editor.limit")));
        output({ type: data.type, text: data.text });
      };
      frame.onload = () =>
        frame.contentWindow?.postMessage(
          {
            engine: [asm, loader, runner].join("\n;\n"),
            input: { code, indexURL, wasm, zip, lock },
          },
          "*",
          [port2, wasm, zip],
        );
      document.body.append(frame);
    });
  } finally {
    port1.close();
    frame.remove();
  }
}
