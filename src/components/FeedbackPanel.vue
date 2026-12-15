<script setup lang="ts">
import { ref } from "vue";
import { request, save } from "../api/client";
import { ElMessage } from "element-plus";
const props = defineProps<{ admin?: boolean }>();
type Ticket = {
  id: number;
  created: string;
  content: string;
  state: string;
  note?: string;
};
const rows = ref<Ticket[]>([]),
  content = ref(""),
  error = ref(""),
  busy = ref(false),
  page = ref(1),
  more = ref(false);
async function load(n = 1, ticket?: Ticket, submit = false) {
  if (busy.value) return;
  busy.value = true;
  error.value = "";
  try {
    if (ticket)
      await save("/feedback/" + ticket.id, {
        state: ticket.state,
        note: ticket.note,
      });
    if (submit) {
      await save("/feedback", { content: content.value });
      content.value = "";
    }
    if (ticket || submit)
      ElMessage.success(ticket ? "处理记录已保存" : "反馈已提交");
    const data = await request<{ items: Ticket[]; more: boolean }>(
      "/feedback?page=" + n + (props.admin ? "&all=1" : ""),
    );
    rows.value = data.items;
    more.value = data.more;
    page.value = n;
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    busy.value = false;
  }
}
load();
</script>
<template>
  <section
    class="card module"
    style="margin-top: 20px; overflow-wrap: anywhere"
  >
    <h2>{{ admin ? "反馈处理" : "我的反馈" }}</h2>
    <form v-if="!admin" @submit.prevent="load(1, undefined, true)">
      <label
        >反馈内容<textarea
          required
          v-model="content"
          maxlength="1500"
          placeholder="请说明所在页面、操作步骤和遇到的问题，请勿填写密码或身份信息"
        ></textarea>
      </label>
      <button class="primary" :disabled="busy || !content.trim()">
        提交反馈
      </button>
    </form>
    <p v-if="error" role="alert">
      {{ error }} <button @click="load(page)">重试</button>
    </p>
    <p v-else-if="busy">处理中…</p>
    <p v-else-if="!rows.length">暂无反馈</p>
    <article
      v-for="r in rows"
      :key="r.id"
      style="padding: 18px 0; border-top: 1px solid var(--border)"
    >
      <small>#{{ r.id }} · {{ new Date(r.created).toLocaleString() }}</small>
      <p style="white-space: pre-wrap">{{ r.content }}</p>
      <div v-if="admin" class="actions">
        <label
          >处理状态<select v-model="r.state">
            <option>待处理</option>
            <option>处理中</option>
            <option>已处理</option>
          </select></label
        >
        <label>内部备注<input v-model="r.note" maxlength="500" /></label>
        <button :disabled="busy" @click="load(page, r)">保存处理</button>
      </div>
      <span v-else class="tag">{{ r.state }}</span>
    </article>
    <div class="actions">
      <button v-if="page > 1" @click="load(page - 1)">上一页</button
      ><button v-if="more" @click="load(page + 1)">下一页</button>
    </div>
  </section>
</template>
