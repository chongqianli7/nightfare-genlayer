import {
  createClient,
  createAccount,
  generatePrivateKey,
  isSuccessful,
} from "genlayer-js";
import { studionet } from "genlayer-js/chains";
const $ = (id) => document.getElementById(id);
const address = "0xCfB9552a5e79509898f3333C92d78A5F59487DBE";
const sample = "0xa9986d11f823683ef9568a1050fed533c5ccbf14/1";
const store = (key) => address + ":" + key;
let client, me, state, key;
function session() {
  const slot = store($("role").value);
  const secret = sessionStorage.getItem(slot) || generatePrivateKey();
  sessionStorage.setItem(slot, secret);
  const account = createAccount(secret);
  me = account.address.toLowerCase();
  client = createClient({ chain: studionet, account });
  $("wallet").textContent = me;
  render();
}
function show(msg) {
  $("status").textContent = msg;
}
function busy(value) {
  document
    .querySelectorAll("button,input,textarea,select")
    .forEach((x) => (x.disabled = value));
}
async function run(fn) {
  busy(true);
  try {
    await fn();
  } catch (err) {
    show(String(err.shortMessage || err.message || err).slice(0, 350));
  } finally {
    busy(false);
    render();
  }
}
async function load(id) {
  id = id.trim().toLowerCase();
  if (!/^0x[a-f0-9]{40}[/][1-9][0-9]{0,3}$/.test(id))
    throw Error("Use an address followed by /number");
  show("Reading accepted state…");
  const result = JSON.parse(
    await client.readContract({
      address,
      functionName: "inspect_record",
      args: [id],
      stateStatus: "accepted",
    }),
  );
  if (!Object.keys(result).length)
    throw Error(
      "Record unavailable. Check the key or refresh after consensus.",
    );
  state = result;
  key = id;
  $("key").value = id;
  location.hash = id;
  show("Accepted state loaded • " + id);
}
function pending() {
  return JSON.parse(localStorage.getItem(store("pending")) || "null");
}
async function receipt() {
  const { hash, id } = pending();
  show("Waiting for validators…");
  $("hash").textContent = hash;
  const r = await client.waitForTransactionReceipt({
    hash,
    waitUntil: "decided",
    interval: 3000,
    retries: 90,
  });
  const status = r.status_name || r.statusName || r.status;
  if (!isSuccessful(r)) {
    if (["ACCEPTED", "FINALIZED", "UNDETERMINED", "CANCELED"].includes(status))
      localStorage.removeItem(store("pending"));
    throw Error(
      status +
        " • " +
        (r.txExecutionResultName || "No decision") +
        " • Check the rules and refresh before retrying.",
    );
  }
  show(status + " • Reading state…");
  await load(id);
  localStorage.removeItem(store("pending"));
  $("line").value = "";
  show(status + " • Transaction succeeded • " + id);
}
async function send(id, functionName, args) {
  if (pending()) return receipt();
  $("status").scrollIntoView({ block: "center" });
  show("Estimating testnet fees…");
  const fees = await client.estimateTransactionFees({
    leaderTimeunitsAllocation: 180n,
    validatorTimeunitsAllocation: 180n,
  });
  show("Submitting to Studionet…");
  const hash = await client.writeContract({
    address,
    functionName,
    args,
    fees,
  });
  localStorage.setItem(store("pending"), JSON.stringify({ hash, id }));
  await receipt();
}
function number(id, max = 9999) {
  const n = Number($(id).value);
  if (!Number.isInteger(n) || n < 1 || n > max)
    throw Error("Choose a whole number between 1 and " + max);
  return n;
}
function prose() {
  const line = $("line").value.trim();
  if (line.length < 8 || line.length > 360)
    throw Error("Write 8–360 characters.");
  return line;
}
function block(tag, parent, msg) {
  const item = document.createElement(tag);
  item.textContent = msg;
  $(parent).append(item);
  return item;
}
function render() {
  $("resume").hidden = $("forget").hidden = !pending();
  $("create").disabled = !!pending();
  $("act").disabled = !!pending() || !state;
  paint();
}
$("role").onchange = session;
$("load").onclick = () => run(() => load($("key").value));
$("example").onclick = () => run(() => load(sample));
$("forget").onclick = () => {
  if (
    !confirm(
      "Stop tracking this hash? This does not cancel the transaction. Save the hash and refresh the record before submitting again.",
    )
  )
    return;
  localStorage.removeItem(store("pending"));
  show("Tracking stopped. Check the record before writing.");
  render();
};
$("resume").onclick = () => run(receipt);
$("num").value = Math.floor(1 + Math.random() * 9999);
session();
$("key").value = location.hash.slice(1) || sample;
if (pending()) $("hash").textContent = pending().hash;
run(() => (pending() ? receipt() : load($("key").value)));
function paint() {
  const paths = state?.routes || [];
  $("count").textContent = state ? paths.length : "–";
  $("points").textContent = (state?.points ?? 0) + " / 12";
  $("target").textContent =
    state?.status === "playing"
      ? [5, 2, 1][state.log.length]
      : state?.status || "—";
  $("board").replaceChildren();
  for (const path of paths) {
    const svg = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "polyline",
    );
    svg.setAttribute(
      "points",
      [...path]
        .map((s, i) => 105 + 180 * i + "," + (42 + 85 * "DHC".indexOf(s)))
        .join(" "),
    );
    $("board").append(svg);
  }
  $("log").replaceChildren();
  for (const [line, h, p, k, left, gain] of state?.log || []) {
    block(
      "small",
      "log",
      9 +
        Number(h) +
        " PM / " +
        k +
        " " +
        p +
        " → " +
        left +
        " routes • +" +
        gain,
    );
    block("p", "log", line);
  }
  const mine = key?.startsWith(me + "/");
  $("review").hidden =
    mine || !["solved", "unresolved"].includes(state?.status);
  $("challenge").disabled = !!pending();
  if (state?.review) {
    const r = state.review;
    block("small", "log", "REVIEW • Line " + (r.line + 1) + " • " + r.defect);
    block("p", "log", r.reason + " • Revised scores " + r.adjusted.join(" / "));
  }
  $("act").disabled ||= !mine || state?.status !== "playing";
  $("hint").textContent = !mine
    ? "Viewing a public file. Open your own case to play."
    : state.status === "playing"
      ? "Unused hours: " +
        ["9", "10", "11"]
          .filter((_, i) => !state.used.includes(String(i)))
          .join(", ") +
        " PM"
      : "Case closed. Open a new file to play again.";
}
$("create").onclick = () =>
  run(() => send(me + "/" + number("num"), "open_case", [number("num")]));
$("act").onclick = () =>
  run(() => send(key, "testify", [key, state.log.length, prose()]));

$("challenge").onclick = () =>
  run(() => {
    const text = $("objection").value.trim();
    if (text.length < 8)
      throw Error("Explain the defect in at least 8 characters.");
    return send(key, "cross_examine", [key, Number($("which").value), text]);
  });
