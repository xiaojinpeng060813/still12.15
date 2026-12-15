<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import { ElMessage } from "element-plus";
import { user, save, roles, demoLogin, type User } from "../api/client";
import type { Page } from "../catalog";
const { page } = defineProps<{ page: Page }>();
const register = page.path === "/register",
  settings = page.path === "/settings",
  router = useRouter();
const name = ref(user.value?.name || ""),
  username = ref(""),
  password = ref(""),
  again = ref(""),
  error = ref(""),
  busy = ref(false);
async function submit() {
  busy.value = true;
  error.value = "";
  try {
    if (settings) {
      user.value = await save<User>("/me", { name: name.value }, "PATCH");
      ElMessage.success("资料已更新");
      return;
    }
    const data = { username: username.value, password: password.value };
    if (register) {
      throw Error("静态预览版不创建真实账号，请使用页面提供的演示账号登录");
    } else {
      const account = demoLogin(data.username, data.password);
      await router.replace(account.roles.includes("admin") ? "/admin" : "/");
    }
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <form class="card module auth" @submit.prevent="submit">
    <h1>{{ page.title }}</h1>
    <template v-if="settings && user"
      ><p>
        {{ user.username }} · {{ user.roles.map((r) => roles[r]).join("、") }}
      </p>
      <label>显示名称<input required maxlength="40" v-model="name" /></label
    ></template>
    <template v-else>
      <p>
        {{ register ? "演示站不开放真实注册，请使用预设演示账号登录" : "登录后浏览学生端与管理端页面。此登录仅用于界面预览，不连接真实账号系统。" }}
      </p>
      <label
        >用户名<input
          required
          pattern="[A-Za-z0-9_]{3,32}"
          placeholder="输入演示账号"
          v-model="username"
          autocomplete="username"
      /></label>
      <label
        >密码<input
          required
          type="password"
          minlength="8"
          maxlength="128"
          :pattern="register ? '(?=.*[A-Za-z])(?=.*[0-9]).{8,128}' : undefined"
          placeholder="输入演示密码"
          v-model="password"
      /></label>
      <label v-if="register"
        >确认密码<input type="password" required v-model="again" /></label
    ></template>
    <p role="alert" class="error">{{ error }}</p>
    <div class="actions">
      <button class="primary" :disabled="busy">
        {{ busy ? "提交中…" : settings ? "保存资料" : page.title }}
      </button>
      <span v-if="!settings && !register" class="muted">学生端 student1 / student1 · 管理端 teacher1 / teacher1</span>
      <RouterLink v-if="!settings && register" to="/login">返回登录</RouterLink>
    </div>
  </form>
</template>
