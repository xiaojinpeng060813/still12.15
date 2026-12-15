import { ref } from "vue";
export type User = { id: number; name: string; username: string; roles: string[]; active: boolean };
export const user = ref<User>();
export const roles: Record<string, string> = { admin: "管理员", teacher: "教师", student: "学生", researcher: "研究人员" };
const demoAccounts: User[] = [
  { id: 1, name: "演示学生", username: "student1", roles: ["student"], active: true },
  { id: 2, name: "演示教师", username: "teacher1", roles: ["admin", "teacher", "researcher"], active: true },
];
const sessionKey = "math-companion-preview-account";

export function restoreDemoSession() {
  try {
    const username = sessionStorage.getItem(sessionKey);
    const account = demoAccounts.find((item) => item.username === username);
    if (account) user.value = { ...account };
  } catch {
    // The preview still works when browser storage is disabled.
  }
}

export function demoLogin(username: string, password: string) {
  const account = demoAccounts.find((item) => item.username === username.trim());
  if (!account || password !== account.username) throw Error("演示账号或密码不正确");
  try {
    sessionStorage.setItem(sessionKey, account.username);
  } catch {
    // Keep this login in memory for the current page.
  }
  user.value = { ...account };
  return user.value;
}

export function allowed(path: string) {
  return !path.startsWith("/admin") || (user.value?.roles.includes("admin") ?? false);
}

export function signOut() {
  try {
    sessionStorage.removeItem(sessionKey);
  } catch {
    // An in-memory login needs no stored session cleanup.
  }
  user.value = undefined;
  location.hash = "#/login";
}

const now = new Date().toISOString();
const courses = [{ id: 1, name: "高等数学（一）", code: "MATH101", description: "函数、极限与连续", active: true }, { id: 2, name: "线性代数", code: "MATH201", description: "向量空间与矩阵", active: true }];
const chapters = [{ id: 1, course_id: 1, name: "函数与极限", position: 1, active: true }, { id: 2, course_id: 1, name: "导数与微分", position: 2, active: true }, { id: 3, course_id: 1, name: "积分学", position: 3, active: true }];
const questions = [{ id: 1, name: "设 f(x)=x²，求 f'(x)，并说明所用定义。", kind: "解答题", chapter_id: 2, active: true, answer: "2x", explanation: "由导数定义计算差商极限。" }, { id: 2, name: "判断：函数在一点可导是否一定连续？", kind: "概念辨析", chapter_id: 2, active: true, answer: "是", explanation: "可导必连续。" }];
const sessions = [{ id: 4, title: "导数定义与余弦定理", mode: "mock", status: "open", created: now }];
const knowledge = { chunks: [{ id: 1, name: "导数的定义", status: "published", source: "高等数学（一）· 第二章", page: 42, content: "函数在一点的导数由差商极限定义。" }], entries: [], items: [], relations: [], nodes: [], more: false };
const generic = { items: [], more: false };
function value(path: string): any {
  const p = path.split("?")[0];
  if (p === "/health" || p === "/ready") return { status: "ok" };
  if (p === "/me") return user.value;
  if (p === "/model") return { mode: "mock", ready: true, provider: "演示界面", model: "示例模型（不调用 API）" };
  if (p === "/learning/notice") return { enabled: false, dataset: "demo" };
  if (p === "/overview") return { banner: "教师预览模式：页面内容为示例数据。", dataset: "demo", current: sessions[0], recent: sessions, review: "复习导数定义与差商", point: "导数定义 · 待独立验证" };
  if (p === "/courses") return { items: courses, more: false };
  if (p === "/chapters") return { items: chapters, more: false };
  if (p === "/questions" || p === "/mistakes") return { items: questions, more: false };
  if (p === "/sessions") return { items: sessions, more: false };
  if (/^\/sessions\/\d+\/messages$/.test(p)) return { session: sessions[0], items: [{ id: 1, role: "user", content: "我不太理解导数定义。", created: now }, { id: 2, role: "assistant", content: "可以先回忆差商的结构：函数值的变化量除以自变量的变化量。", hint_level: 1, difficulty: 2, created: now }], summary: "示例对话仅用于界面预览。", more: false };
  if (p.startsWith("/kb/")) return knowledge;
  if (p === "/my-studies") return { items: [{ id: 1, name: "函数与极限学习任务", status: "未开始", stage: "前测", dataset: "synthetic" }], more: false };
  if (p === "/studies") return { items: [{ id: 1, name: "苏格拉底式对话界面演示项目", status: "草稿", dataset: "synthetic", versions: [{ config: { arms: [], stages: {} } }] }] };
  if (p.startsWith("/studies/")) return { id: 1, name: "苏格拉底式对话界面演示项目", status: "草稿", dataset: "synthetic", versions: [{ config: { arms: [], stages: {} } }] };
  if (p === "/users") return { items: demoAccounts.map((account) => ({ ...account, roles: [...account.roles] })), more: false };
  if (p === "/logs") return { items: [{ id: 1, title: "演示环境已启动", created: now, status: "info" }], more: false };
  if (p.startsWith("/learning/")) {
    if (p.includes("rules")) return { items: [{ id: 1, params: { stable: 3, days: 2, errors: 2, strong: 3, gap: 7, idle: 300, stale: 30 } }], active: 1, more: false };
    if (p.includes("recommend")) return { items: [{ id: 1, title: "导数定义练习", knowledge_point: "导数定义", status: "待查看", reason: "示例：近期学习记录提示可复习差商定义。", exercise: questions[0] }], more: false };
    if (p.includes("course")) return { points: [{ id: 1, name: "导数的定义", state: "待独立验证", explanation: "示例画像，仅用于界面展示。", evidence_count: 2 }] };
    if (p.includes("stats")) return { points: [], items: [], total: 8, active: 6, completed: 3, more: false };
    if (p.includes("profile")) return { events: [], items: [], history: [] };
    return { items: [{ id: 1, type: "示例学习事件", created: now, knowledge_point: "导数的定义", source: "合成演示数据" }], more: false, active: 1 };
  }
  if (p === "/feedback") return { items: [], more: false };
  return generic;
}
export async function request<T>(path: string, _options: RequestInit = {}): Promise<T> { return value(path) as T; }
export async function save<T>(path: string, data: unknown, _method = "POST"): Promise<T> {
  if (path === "/login") return demoLogin((data as any)?.username || "", (data as any)?.password || "") as T;
  if (path === "/me") return { ...user.value, ...(data as object) } as T;
  return { ok: true, status: "已记录（仅演示，不会持久保存）", id: 1, cutoff: now, before: "S0", after: "S0", count: 1 } as T;
}
