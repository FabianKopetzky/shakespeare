<script setup lang="ts">
import { onMounted, ref, watch } from "vue";
import type {
  FormMode,
  DataType,
  ComputedProperty,
  Parameter,
} from "../../types/schema";
import { useWidget } from "../../composables/widget";
import { useContentStore } from "../../stores/content";
import { useConditionUtils } from "../../utils/conditionUtils";
import { storeToRefs } from "pinia";
import { useI18n } from "vue-i18n";

const { t } = useI18n();

interface Props {
  mode: FormMode;
  computedProperty: ComputedProperty | undefined;
}
const props = defineProps<Props>();
const open = defineModel<boolean>("open", { default: false });

const { displayError } = useWidget();
const { computedProperties, storyVariables } = storeToRefs(useContentStore());

const propertyName = ref<string>("");
const params = ref<Parameter[]>([]);
const returnType = ref<DataType>("Boolean");

const showCreateConfirm = ref<boolean>(false);

const { typeMeta } = useConditionUtils();

const typeOptions = (Object.keys(typeMeta) as DataType[]).map((type) => ({
  label: typeMeta[type].label,
  value: type,
  icon: typeMeta[type].icon,
}));

function addParam() {
  params.value.push({ name: "", type: "Integer" });
}

function removeParam(index: number) {
  params.value.splice(index, 1);
}

onMounted(() => {
  if (props.mode === "Update" && props.computedProperty) {
    propertyName.value = props.computedProperty.name;
    params.value = props.computedProperty.params.map((p) => ({ ...p }));
    returnType.value = props.computedProperty.returnType;
  }
});

watch(open, (isOpen) => {
  if (isOpen) {
    if (props.mode === "Create") clear();
    else if (props.mode === "Update") {
      propertyName.value = props.computedProperty?.name ?? "";
      params.value =
        props.computedProperty?.params.map((p) => ({ ...p })) ?? [];
      returnType.value = props.computedProperty?.returnType ?? "Boolean";
    }
  }
});

const emit = defineEmits<{
  (e: "submit", computedProperty: ComputedProperty): void;
}>();

function isValidIdentifier(value: string) {
  return /^[A-Za-z0-9_]+$/.test(value);
}

function submit() {
  if (!propertyName.value || propertyName.value.length <= 0) {
    displayError(t("computed.errors.nameEmpty"));
    return;
  }

  if (propertyName.value.length >= 30) {
    displayError(t("computed.errors.nameTooLong", { max: 29 }));
    return;
  }
  if (!isValidIdentifier(propertyName.value)) {
    displayError(t("computed.errors.nameInvalid"));
    return;
  }
  if (
    props.mode === "Create" &&
    computedProperties.value.find((c) => c.name == propertyName.value)
  ) {
    displayError(t("computed.errors.duplicate"));
    return;
  }
  if (
    props.mode === "Create" &&
    storyVariables.value.find((c) => c.name == propertyName.value)
  ) {
    displayError(t("computed.errors.duplicateVariable"));
    return;
  }

  if (!returnType.value || returnType.value.length <= 0) {
    displayError(t("computed.errors.noReturnType"));
    return;
  }

  for (const param of params.value) {
    if (!param.name || param.name.length <= 0) {
      displayError(t("params.errors.nameEmpty"));
      return;
    }
    if (!isValidIdentifier(param.name)) {
      displayError(t("params.errors.nameInvalid"));
      return;
    }
    if (param.name.length >= 20) {
      displayError(t("params.errors.nameTooLong", { max: 19 }));
      return;
    }
    if (!param.type || param.type.length <= 0) {
      displayError(t("params.errors.noType", { param: param.name }));
      return;
    }
  }

  const names = params.value.map((p) => p.name);
  if (new Set(names).size !== names.length) {
    displayError(t("params.errors.notUnique"));
    return;
  }

  emit("submit", {
    name: propertyName.value,
    params: params.value.map((p) => ({ ...p })),
    returnType: returnType.value,
  });
  open.value = false;
  clear();
}

function clear() {
  propertyName.value = "";
  params.value = [];
  returnType.value = "Boolean";
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="
      props.mode === 'Create'
        ? t('computed.addTitle')
        : t('computed.editTitle')
    ">
    <template #body>
      <div class="flex flex-col gap-4 justify-start items-start">
        <UFormField
          class="w-full"
          :label="t('computed.name')"
          :help="t('computed.nameHelp')">
          <UInput
            class="w-full"
            :disabled="props.mode !== 'Create'"
            v-model="propertyName" />
        </UFormField>

        <UFormField class="w-full" :label="t('computed.returnType')">
          <USelect
            class="w-full"
            :disabled="props.mode !== 'Create'"
            v-model="returnType"
            :items="typeOptions"
            :leading-icon="typeMeta[returnType].icon"
            value-key="value"
            label-key="label" />
        </UFormField>

        <div class="flex flex-col gap-2 w-full">
          <div
            class="flex flex-row items-center w-full"
            :class="params.length > 0 ? 'justify-between' : 'justify-end'">
            <span v-if="params.length > 0" class="text-sm font-medium"
              >{{ t("params.title") }}</span
            >
            <UButton
              variant="ghost"
              color="neutral"
              icon="material-symbols:add-box-sharp"
              size="xs"
              @click="addParam">
              {{ t("params.add") }}
            </UButton>
          </div>

          <div
            v-for="(param, index) in params"
            :key="index"
            class="flex flex-row gap-2 items-start w-full">
            <UFormField
              class="flex-1"
              :label="index === 0 ? t('params.name') : undefined">
              <UInput
                class="w-full"
                :placeholder="t('params.namePlaceholder')"
                v-model="param.name" />
            </UFormField>

            <UFormField class="w-40" :label="index === 0 ? t('params.type') : undefined">
              <USelect
                class="w-full"
                v-model="param.type"
                :items="typeOptions"
                :leading-icon="typeMeta[param.type].icon"
                value-key="value"
                label-key="label" />
            </UFormField>

            <UButton
              variant="ghost"
              color="secondary"
              icon="material-symbols:delete-outline-sharp"
              class="self-end"
              :class="index === 0 ? 'mt-1' : undefined"
              @click="removeParam(index)" />
          </div>
        </div>
      </div>
    </template>
    <template #footer>
      <div class="flex flex-row gap-4 justify-end w-full">
        <UButton variant="ghost" color="neutral" @click="open = false">
          {{ $t("common.cancel") }}
        </UButton>
        <UButton @click="showCreateConfirm = true">{{
          props.mode === "Create" ? $t("common.add") : $t("common.update")
        }}</UButton>
      </div>
    </template>
  </UModal>
  <ConfirmDialog
    v-model:open="showCreateConfirm"
    :title="t('computed.createConfirm.title')"
    :description="
      t('computed.createConfirm.description', { property: propertyName })
    "
    :confirm-label="t('computed.createConfirm.confirm')"
    color="primary"
    icon="material-symbols:delete-outline"
    @confirm="submit" />
</template>
