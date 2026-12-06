<script setup lang="ts">
import { onMounted, ref, watch } from "vue";
import {
  type FormMode,
  type DataType,
  type CustomFieldSchema,
  type CustomFieldModel,
} from "../../types/schema";
import { useWidget } from "../../composables/widget";
import { useContentStore } from "../../stores/content";
import { useConditionUtils } from "../../utils/conditionUtils";
import { storeToRefs } from "pinia";
import { useI18n } from "vue-i18n";

const { t } = useI18n();

interface Props {
  mode: FormMode;
  field: CustomFieldSchema | undefined;
}
const props = defineProps<Props>();
const open = defineModel<boolean>("open", { default: false });

const { displayError } = useWidget();
const { customFields } = storeToRefs(useContentStore());

const fieldName = ref<string>("");
const fieldLabel = ref<string>("");
const fieldType = ref<DataType>("Integer");
const fieldDefault = ref<number | string | boolean>(0);
const fieldModel = ref<CustomFieldModel>("dialogue");

const { typeMeta, fieldMeta } = useConditionUtils();

const typeOptions = (Object.keys(typeMeta) as DataType[]).map((type) => ({
  label: typeMeta[type].label,
  value: type,
  icon: typeMeta[type].icon,
}));

const modelOptions = (Object.keys(fieldMeta) as CustomFieldModel[]).map(
  (m) => ({
    label: fieldMeta[m].label,
    value: m,
    icon: fieldMeta[m].icon,
  }),
);

function defaultForType(type: DataType): number | string | boolean {
  if (type === "Integer") return 0;
  if (type === "Boolean") return false;
  return "";
}

function onTypeChange(type: DataType) {
  fieldType.value = type;
  fieldDefault.value = defaultForType(type);
}

onMounted(() => {
  if (props.mode === "Update" && props.field) {
    fieldName.value = props.field.name;
    fieldType.value = props.field.type;
    fieldDefault.value = props.field.defaultValue;
    fieldModel.value = props.field.model;
    fieldLabel.value = props.field.label;
  }
});

watch(open, (isOpen) => {
  if (isOpen) {
    if (props.mode === "Create") clear();
    else if (props.mode === "Update") {
      fieldName.value = props.field?.name ?? "";
      fieldType.value = props.field?.type ?? "Integer";
      fieldDefault.value = props.field?.defaultValue ?? 0;
      fieldModel.value = props.field?.model ?? "dialogue";
      fieldLabel.value = props.field?.label ?? "";
    }
  }
});

const emit = defineEmits<{
  (e: "submit", field: CustomFieldSchema): void;
}>();

function submit() {
  if (!fieldName.value || fieldName.value.length <= 0) {
    displayError(t("extensions.errors.nameEmpty"));
    return;
  }
  if (fieldName.value.length >= 25) {
    displayError(t("extensions.errors.nameTooLong", { max: 24 }));
    return;
  }
  if (!/^[A-Za-z0-9_]+$/.test(fieldName.value)) {
    displayError(t("extensions.errors.nameInvalid"));
    return;
  }
  if (!fieldLabel.value || fieldLabel.value.length <= 0) {
    displayError(t("extensions.errors.labelEmpty"));
    return;
  }
  if (fieldLabel.value.length >= 30) {
    displayError(t("extensions.errors.labelTooLong", { max: 29 }));
    return;
  }
  if (!fieldType.value || fieldType.value.length <= 0) {
    displayError(t("storyVariables.errors.noType"));
    return;
  }
  if (!fieldModel.value || fieldModel.value.length <= 0) {
    displayError(t("extensions.errors.noModel"));
    return;
  }
  if (
    fieldType.value === "Integer" &&
    (fieldDefault.value === "" || isNaN(Number(fieldDefault.value)))
  ) {
    displayError(t("storyVariables.errors.defaultNotNumber"));
    return;
  }

  if (
    props.mode === "Create" &&
    customFields.value.find((f) => f.name == fieldName.value)
  ) {
    displayError(t("extensions.errors.duplicate"));
    return;
  }

  const defaultValue: number | string | boolean =
    fieldType.value === "Integer"
      ? Number(fieldDefault.value)
      : fieldDefault.value;

  emit("submit", {
    name: fieldName.value,
    type: fieldType.value,
    defaultValue,
    model: fieldModel.value,
    label: fieldLabel.value,
  });
  open.value = false;
  clear();
}

function clear() {
  fieldName.value = "";
  fieldType.value = "Integer";
  fieldDefault.value = 0;
  fieldModel.value = "dialogue";
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="
      props.mode === 'Create'
        ? t('extensions.addTitle')
        : t('extensions.editTitle')
    ">
    <template #body>
      <div class="flex flex-col gap-4 justify-start items-start">
        <UFormField
          class="w-full"
          :label="t('extensions.model')"
          :help="t('extensions.modelHelp')">
          <USelect
            class="w-full"
            :disabled="props.mode !== 'Create'"
            v-model="fieldModel"
            :leading-icon="fieldMeta[fieldModel].icon"
            :items="modelOptions"
            value-key="value"
            label-key="label" />
        </UFormField>
        <UFormField
          class="w-full"
          :label="t('extensions.key')"
          :help="t('extensions.keyHelp')">
          <UInput
            class="w-full"
            :disabled="props.mode !== 'Create'"
            v-model="fieldName" />
        </UFormField>
        <UFormField
          class="w-full"
          :label="t('extensions.label')"
          :help="t('extensions.labelHelp')">
          <UInput class="w-full" v-model="fieldLabel" />
        </UFormField>

        <UFormField
          class="w-full"
          :label="t('extensions.type')"
          :help="t('extensions.typeHelp')">
          <USelect
            class="w-full"
            :disabled="props.mode !== 'Create'"
            :model-value="fieldType"
            :items="typeOptions"
            value-key="value"
            :leading-icon="typeMeta[fieldType].icon"
            label-key="label"
            @update:model-value="onTypeChange" />
        </UFormField>

        <UFormField
          class="w-full"
          :label="t('extensions.default')"
          :help="t('extensions.defaultHelp')">
          <USelect
            v-if="fieldType === 'Boolean'"
            class="w-full"
            v-model="fieldDefault"
            :items="[
              { label: 'true', value: true },
              { label: 'false', value: false },
            ]"
            value-key="value"
            label-key="label" />
          <UInput
            v-else
            class="w-full"
            v-model="fieldDefault"
            :type="fieldType === 'Integer' ? 'number' : 'text'"
            :icon="typeMeta[fieldType].icon" />
        </UFormField>
      </div>
    </template>
    <template #footer>
      <div class="flex flex-row gap-4 justify-end w-full">
        <UButton variant="ghost" color="neutral" @click="open = false">
          {{ $t("common.cancel") }}
        </UButton>
        <UButton @click="submit">{{
          props.mode === "Create" ? $t("common.add") : $t("common.update")
        }}</UButton>
      </div>
    </template>
  </UModal>
</template>
