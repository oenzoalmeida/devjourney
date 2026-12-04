/* Roda dentro do iframe sandbox (origem opaca, sem allow-same-origin). Recebe o HTML do aluno, remove tudo que executa
   ou carrega recursos e aplica o resultado. A CSP desta página bloqueia scripts inline, rede e frames. */
const DROP = "script,iframe,frame,object,embed,link,meta,base,form,audio,video,source,track,portal";
addEventListener("message", (e) => {
  if (e.source !== parent || !e.data || typeof e.data.code !== "string") return;
  const doc = new DOMParser().parseFromString(e.data.code.slice(0, 12000), "text/html");
  doc.querySelectorAll(DROP).forEach((n) => n.remove());
  for (const el of doc.querySelectorAll("*")) for (const a of [...el.attributes]) {
    const n = a.name.toLowerCase(), v = a.value.trim().toLowerCase();
    if (n.startsWith("on") || n === "srcdoc" || ((n === "href" || n === "src" || n === "action" || n === "formaction" || n === "xlink:href") && !(v.startsWith("#") || v.startsWith("data:image/")))) el.removeAttribute(a.name);
  }
  for (const st of doc.querySelectorAll("style")) st.textContent = st.textContent.replace(/@import[^;]*;?/gi, "").replace(/url\(\s*(?!["']?data:image\/)[^)]*\)/gi, "none");
  for (const el of doc.querySelectorAll("[style]")) el.setAttribute("style", el.getAttribute("style").replace(/url\(\s*(?!["']?data:image\/)[^)]*\)/gi, "none"));
  document.head.querySelectorAll("style").forEach((n) => n.remove());
  for (const st of [...doc.head.querySelectorAll("style")]) document.head.append(document.adoptNode(st));
  document.body.replaceChildren(...[...doc.body.childNodes].map((n) => document.adoptNode(n)));
});
parent.postMessage({ ready: true }, "*");
