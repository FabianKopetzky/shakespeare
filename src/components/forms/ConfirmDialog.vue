<script setup lang="ts">
import { useI18n } from "vue-i18n";

interface Props {
  title?: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  color?: "error" | "primary" | "warning" | "neutral";
  icon?: string;
}

// text defaults come from en.json, so they follow the editor language
const props = withDefaults(defineProps<Props>(), {
  color: "error",
  icon: "material-symbols:warning-outline",
});

const open = defineModel<boolean>("open", { default: false });
const { t } = useI18n();

const emit = defineEmits<{
  (e: "confirm"): void;
  (e: "cancel"): void;
}>();

function onConfirm() {
  open.value = false;
  emit("confirm");
}
function onCancel() {
  open.value = false;
  emit("cancel");
}
</script>

<template>
  <UModal v-model:open="open" :title="props.title ?? t('confirmDialog.title')">
    <template #body>
      <div class="flex flex-row gap-4 items-start">
        <p>{{ props.description ?? t("confirmDialog.description") }}</p>
      </div>
    </template>

    <template #footer>
      <div class="flex flex-row gap-4 justify-end w-full">
        <UButton variant="ghost" color="neutral" @click="onCancel">
          {{ props.cancelLabel ?? t("common.cancel") }}
        </UButton>
        <UButton :color="color" @click="onConfirm">
          {{ props.confirmLabel ?? t("common.confirm") }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>
