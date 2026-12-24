<script setup lang="ts">
import { useRouter } from "vue-router";
import { useSessionStore } from "../stores/session";

const router = useRouter();
const session = useSessionStore();
async function signOut() {
  await session.signOut();
  await router.replace({ name: "login" });
}
</script>

<template>
  <div class="app-shell">
    <aside class="sidebar">
      <a class="brand" href="/">
        <span class="brand-mark small">π</span> piwork
      </a>
      <nav class="nav-list" aria-label="Main navigation">
        <a class="nav-item active" href="/">Chat</a>
        <a class="nav-item" href="/projects">Projects</a>
        <a class="nav-item" href="/documents">Documents</a>
        <a class="nav-item" href="/skills">Skills</a>
        <a class="nav-item" href="/scheduled-tasks">Scheduled tasks</a>
      </nav>
      <div class="sidebar-footer">
        <span class="avatar">{{ (session.user?.name || session.user?.email || "U").slice(0, 1).toUpperCase() }}</span>
        <span class="user-label">{{ session.user?.name || session.user?.email }}</span>
        <button class="icon-button" type="button" aria-label="Sign out" @click="signOut">↗</button>
      </div>
    </aside>
    <main class="workspace">
      <header class="topbar">
        <span>Workspace</span>
        <span class="connection-state"><i></i> Connected</span>
      </header>
      <section class="welcome">
        <p class="eyebrow">PI AGENT WORKSPACE</p>
        <h1>What would you like to work on?</h1>
        <p class="muted">
          Vue 3 frontend foundation is connected to the existing Piwork API.
          Chat streaming and the remaining workspace modules are the next migration slices.
        </p>
        <div class="notice">
          <strong>Migration scaffold</strong>
          <span>This page is not yet the full chat experience. The original Next.js UI remains available.</span>
        </div>
      </section>
    </main>
  </div>
</template>
