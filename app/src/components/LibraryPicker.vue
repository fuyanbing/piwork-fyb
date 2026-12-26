<script setup lang="ts">
import { ElDialog } from "element-plus";
import { ref, computed } from "vue";
import { FileText, Folder, CornerLeftUp } from "lucide-vue-next";
import { t } from "../i18n";
import { useResource } from "../composables/actions";
import State from "./State.vue";
import type { LibraryFile } from "../types/library";
const props = defineProps<{ limit: number }>();
defineEmits<{ selected: [files: LibraryFile[]]; close: [] }>();
const { data, loading, error, load } = useResource<LibraryFile[]>(
  () => "/api/library",
  [],
);
const query = ref(""),
  parent = ref<string | null>(null),
  selection = ref<LibraryFile[]>([]);
const list = computed(() =>
  data.value.filter((f) =>
    query.value
      ? f.name.toLowerCase().includes(query.value.toLowerCase())
      : f.parentId === parent.value,
  ),
);
function enter(id: string | null) {
  parent.value = id;
  query.value = "";
}
</script>
<template>
  <ElDialog
    class="library-picker"
    :model-value="true"
    @close="$emit('close')"
    :title="t('chat.chooseLibraryFiles')"
  >
    <input
      class="field"
      v-model.trim="query"
      :placeholder="t('chat.searchLibraryFiles')"
    />
    <State :loading="loading" :error="error" @retry="load">
      <div class="mt-2 max-h-[45vh] overflow-auto">
        <button
          class="item"
          v-if="parent"
          @click="enter(data.find((f) => f.id === parent)?.parentId || null)"
        >
          <CornerLeftUp />{{ t("auth.back") }}
        </button>
        <template v-for="file in list" :key="file.id">
          <button
            v-if="file.kind === 'folder'"
            class="item"
            @click="enter(file.id)"
          >
            <Folder />{{ file.name }}
          </button>
          <label v-else class="item"
            ><input
              type="checkbox"
              :value="file"
              v-model="selection"
              :disabled="
                selection.length >= props.limit && !selection.includes(file)
              "
            /><FileText /><span class="truncate">{{ file.name }}</span></label
          >
        </template>
        <p v-if="!list.length" class="muted p-4">
          {{ t("chat.libraryEmpty") }}
        </p>
      </div></State
    ><template #footer
      ><button
        class="btn solid"
        :disabled="!selection.length"
        @click="$emit('selected', selection)"
      >
        {{ t("chat.libraryDone") }} ({{ selection.length }})
      </button></template
    ></ElDialog
  >
</template>
