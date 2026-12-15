import { defineStore } from "pinia";
import { request } from "../api/client";
export const useSession = defineStore("session", {
  state: () => ({
    status: "连接中",
    goal: "",
    question: "",
    steps: "",
    answer: "",
    reason: "",
    difficulty: "",
    formula: "",
  }),
  getters: {
    hasDraft: (state) =>
      Boolean(
        state.answer ||
        state.reason ||
        state.difficulty ||
        state.question ||
        state.steps ||
        state.formula,
      ),
  },
  actions: {
    clearDraft() {
      this.answer =
        this.reason =
        this.difficulty =
        this.question =
        this.steps =
        this.formula =
          "";
    },
    async check() {
      this.status = "连接中";
      try {
        const result = await request<{ status: string }>("/health");
        if (result.status !== "ok") throw Error();
        try {
          await request("/ready");
          this.status = "服务在线";
        } catch {
          this.status = "服务未就绪，请检查数据库迁移";
        }
      } catch {
        this.status = "连接失败";
      }
    },
  },
});
