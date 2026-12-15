<script setup lang="ts">
import { ref, reactive } from "vue";
import { ElMessage } from "element-plus";
import Heading from "../components/Heading.vue";
import FeedbackPanel from "../components/FeedbackPanel.vue";
import { request, save } from "../api/client";
import type { Page } from "../catalog";
const props = defineProps<{ page: Page }>();
const topic = props.page.path.split("/").pop()!;
const usage = topic === "usage",
  book = topic === "mistakes",
  cases = topic === "cases",
  settings = topic === "settings",
  hints = topic === "hints";
const path = usage || book ? "/" + topic : "/manage/" + topic;
const filters = reactive({
  q: "",
  filter: "",
  start: "",
  end: "",
  model: "",
  status: "",
  mode: "",
});
const blank = () => ({
  banner: "",
  enabled: false,
  cap: 5,
  title: "",
  content: "",
  state: "草稿",
});
type Version = {
  key: string;
  version: number;
  actor: number;
  created: string;
  data: ReturnType<typeof blank>;
  reason: string;
};
type Result = {
  items: Version[];
  more: boolean;
  mode: string;
  ready: boolean;
  embedding: boolean;
  cap: number;
};
type Usage = {
  mode: string;
  provider: string;
  model: string;
  status: string;
  count: number;
  ms: number | null;
  samples: number;
  inputs: number | null;
  outputs: number | null;
};
type Wrong = {
  id: number;
  title: string | null;
  reviewed: boolean;
  created: string;
  dataset: string;
  h: number | null;
};
const state = ref<Result>(),
  stats = ref<Usage[]>([]),
  mistakes = ref<Wrong[]>([]);
const historyKey = ref(""),
  form = ref(blank()),
  reason = ref(""),
  key = ref(""),
  version = ref(0),
  busy = ref(false),
  error = ref(""),
  number = ref(1);
function edit(row?: Version) {
  if (cases && row)
    document.querySelector(".editor")?.scrollIntoView({ block: "center" });
  form.value = { ...blank(), ...row?.data };
  key.value = row?.key || "";
  version.value = row?.version || 0;
  reason.value = "";
}
async function load(
  n = 1,
  history = historyKey.value,
  action?: () => Promise<unknown>,
): Promise<void> {
  if (busy.value) return;
  busy.value = true;
  error.value = "";
  try {
    if (action) {
      await action();
      ElMessage.success("已保存");
      edit();
    }
    const query = new URLSearchParams({
      ...filters,
      page: String(n),
      history,
      q: history ? "" : filters.q,
    });
    const url = path + "?" + query;
    if (usage) stats.value = (await request<{ items: Usage[] }>(url)).items;
    else if (book) {
      const res = await request<{ items: Wrong[]; more: boolean }>(url);
      mistakes.value = res.items;
      if (n > 1 && !res.items.length) {
        busy.value = false;
        return await load(n - 1);
      }
      more.value = res.more;
    } else {
      state.value = await request<Result>(url);
      more.value = state.value.more;
      if (!history && !cases) edit(state.value.items[0]);
    }
    number.value = n;
    historyKey.value = history;
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    busy.value = false;
  }
}
const more = ref(false);
function publish() {
  const f = form.value;
  const data = settings
    ? { banner: f.banner }
    : hints
      ? { enabled: f.enabled, cap: f.cap }
      : { title: f.title, content: f.content, state: f.state };
  load(1, "", () =>
    save(path, {
      key: key.value,
      version: version.value,
      reason: reason.value,
      data,
    }),
  );
}
const label: Record<string, string> = {
  ok: "成功",
  failed: "失败",
  pending: "进行中",
};
load();
</script>
<template>
  <Heading :page />
  <section class="card ops">
    <form
      v-if="usage || book || (cases && !historyKey)"
      class="bar"
      @submit.prevent="load(1)"
    >
      <template v-if="usage">
        <label
          >开始日期（UTC）<input
            type="date"
            v-model="filters.start"
            :max="filters.end"
        /></label>
        <label
          >结束日期（UTC）<input
            type="date"
            v-model="filters.end"
            :min="filters.start"
        /></label>
        <label
          >模型名称<input v-model.trim="filters.model" placeholder="完整名称"
        /></label>
        <label
          >模式<select v-model="filters.mode">
            <option value="">全部</option>
            <option value="mock">模拟</option>
            <option value="real">真实</option>
          </select></label
        >
        <label
          >调用状态<select v-model="filters.status">
            <option value="">全部</option>
            <option v-for="(v, k) in label" :key="k" :value="k">{{ v }}</option>
          </select></label
        >
      </template>
      <label v-if="book"
        >复习进度<select v-model="filters.filter">
          <option value="">全部</option>
          <option value="todo">待复习</option>
          <option value="done">已复习</option>
        </select></label
      >
      <label v-if="cases"
        >案例标题<input v-model.trim="filters.q" type="search"
      /></label>
      <button class="primary" :disabled="busy">查询</button>
    </form>
    <p v-if="busy" role="status">正在处理…</p>
    <p v-if="error" role="alert">
      {{ error }} <button @click="load(number)">重新加载</button>
    </p>
    <template v-if="usage">
      <p>
        按教学会话的调用记录分组，含本地策略和模拟调用。平均耗时只计已记录耗时的请求。任一条用量缺失时，该组对应合计显示未知。
      </p>
      <div class="scroll" tabindex="0">
        <table>
          <caption>
            共
            {{
              stats.reduce((s, x) => s + x.count, 0)
            }}
            次调用
          </caption>
          <thead>
            <tr>
              <th>模式 / 服务</th>
              <th>模型</th>
              <th>结果</th>
              <th>次数</th>
              <th>平均毫秒 / 样本</th>
              <th>输入 Token</th>
              <th>输出 Token</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(r, i) in stats" :key="i">
              <td>
                {{ r.mode === "mock" ? "模拟" : r.mode }} · {{ r.provider }}
              </td>
              <td>{{ r.model }}</td>
              <td>{{ label[r.status] || r.status }}</td>
              <td>{{ r.count }}</td>
              <td>{{ r.ms ?? "未知" }} / {{ r.samples }}</td>
              <td>{{ r.inputs ?? "未知" }}</td>
              <td>{{ r.outputs ?? "未知" }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="!stats.length && !error && !busy">没有符合条件的调用记录</p>
    </template>
    <template v-else-if="book">
      <p>
        仅收录已完成推荐练习中，数学工具判定与参考结果不一致的记录。复习标记仅供自己整理。
      </p>
      <article v-for="m in mistakes" :key="m.id">
        <small
          >{{ new Date(m.created).toLocaleString() }} · {{ m.dataset }} ·
          {{ m.h == null ? "提示未知" : "H" + m.h }}</small
        >
        <h3>{{ m.title || "原题已失效或不可访问" }}</h3>
        <button
          v-if="m.title"
          :disabled="busy"
          @click="
            load(number, '', () =>
              save('/mistakes/' + m.id, { reviewed: !m.reviewed }),
            )
          "
        >
          {{ m.reviewed ? "已复习 · 撤销" : "标记已复习" }}
        </button>
      </article>
      <p v-if="!mistakes.length && !error && !busy">暂无符合条件的错题</p>
    </template>
    <template v-else-if="state">
      <div v-if="historyKey" class="bar">
        <h2>版本历史</h2>
        <button @click="load(1, '')">返回当前版本</button>
      </div>
      <form v-else class="editor" @submit.prevent="publish">
        <template v-if="settings">
          <h2>服务配置</h2>
          <p>
            模型模式 {{ state.mode }} · 模型配置{{
              state.ready ? "就绪" : "未就绪"
            }}
            · 向量配置{{
              state.embedding ? "就绪" : "未就绪"
            }}。连接与密钥由服务器环境管理。
          </p>
          <label
            >登录后首页公告<textarea
              v-model="form.banner"
              maxlength="160"
              placeholder="留空并保存可撤下公告"
            />
          </label>
        </template>
        <template v-if="hints">
          <h2>普通对话提示上限 · 当前生效 H{{ state.cap }}</h2>
          <p>
            新对话轮次使用此设置。关闭后恢复服务器默认值，启用时取服务器上限与所选上限的较低值。无提示任务仍为
            H0。
          </p>
          <label
            >策略状态<select v-model="form.enabled">
              <option :value="true">启用自定义上限</option>
              <option :value="false">使用服务器默认值</option>
            </select></label
          >
          <label
            >提示上限<select v-model="form.cap" :disabled="!form.enabled">
              <option
                v-for="(name, i) in [
                  '无提示',
                  '开放式追问',
                  '方向性提示',
                  '概念或条件',
                  '中间步骤',
                  '完整示范',
                ]"
                :key="i"
                :value="i"
              >
                H{{ i }} · {{ name }}
              </option>
            </select></label
          >
        </template>
        <template v-if="cases">
          <h2>{{ key ? "编辑案例" : "新建案例" }}</h2>
          <label
            >标题<input required v-model.trim="form.title" maxlength="100"
          /></label>
          <label
            >案例内容<textarea
              required
              v-model.trim="form.content"
              maxlength="5000"
              placeholder="仅录入已去标识化的案例，审核状态供内部管理使用"
            />
          </label>
          <label
            >审核状态<select v-model="form.state">
              <option>草稿</option>
              <option>待审核</option>
              <option>已审核</option>
              <option>停用</option>
            </select></label
          >
        </template>
        <label
          >变更说明<input required v-model.trim="reason" maxlength="200"
        /></label>
        <div class="bar">
          <button class="primary" :disabled="busy || !reason">保存新版本</button
          ><button v-if="cases && key" type="button" @click="edit()">
            取消编辑
          </button>
        </div>
      </form>
      <article v-for="r in state.items" :key="r.key + r.version">
        <small
          >v{{ r.version }} · {{ new Date(r.created).toLocaleString() }} ·
          操作人 #{{ r.actor }}</small
        >
        <h3 v-if="cases">{{ r.data.title }} · {{ r.data.state }}</h3>
        <p>
          {{
            cases
              ? r.data.content
              : settings
                ? r.data.banner || "无公告"
                : r.data.enabled
                  ? "上限 H" + r.data.cap
                  : "服务器默认"
          }}
        </p>
        <p>变更说明 · {{ r.reason }}</p>
        <div v-if="!historyKey" class="bar">
          <button v-if="cases" @click="edit(r)">编辑</button
          ><button @click="load(1, r.key)">查看历史</button>
        </div>
      </article>
      <p v-if="!state.items.length">暂无版本记录</p>
    </template>
    <div class="bar" v-if="number > 1 || more">
      <button v-if="number > 1" @click="load(number - 1)">上一页</button>第
      {{ number }} 页<button v-if="more" @click="load(number + 1)">
        下一页
      </button>
    </div>
  </section>
  <FeedbackPanel v-if="settings" admin />
</template>
<style scoped>
.ops {
  padding: clamp(16px, 3vw, 30px);
  overflow-wrap: anywhere;
  min-width: 0;
}
.bar {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  align-items: end;
}
.bar label {
  flex: 1 1 145px;
  min-width: 0;
}
.editor {
  display: grid;
  gap: 16px;
  max-width: 680px;
}
article {
  padding: 18px 0;
  border-top: 1px solid var(--border);
  margin-top: 18px;
}
p {
  white-space: pre-wrap;
  color: var(--muted);
  margin: 12px 0;
}
.scroll {
  overflow: auto;
}
table {
  min-width: 740px;
}
th,
td {
  padding: 12px;
  text-align: left;
}
textarea {
  min-height: 108px;
}
</style>
