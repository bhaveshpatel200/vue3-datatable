<script setup lang="ts">
import type { FilterCondition } from '@bhplugin/datatable-core';
import { nextTick, onBeforeUnmount, onMounted, useTemplateRef } from 'vue';

defineProps<{ conditions: readonly FilterCondition[]; active: FilterCondition; labels: Readonly<Record<FilterCondition, string>>; label: string }>();
const emit = defineEmits<{ select: [condition: FilterCondition]; close: [returnFocus: boolean] }>();
const menu = useTemplateRef<HTMLElement>('menu');

const onDocumentClick = (): void => {
    emit('close', false);
};
const onKeydown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') {
        event.stopPropagation();
        emit('close', true);
        return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const items = [...(menu.value?.querySelectorAll('button') ?? [])];
    const current = items.indexOf(document.activeElement as HTMLButtonElement);
    const step = event.key === 'ArrowDown' ? 1 : -1;
    items[(current + step + items.length) % items.length]?.focus();
};

onMounted(() => {
    document.addEventListener('click', onDocumentClick);
    void nextTick(() => menu.value?.querySelector<HTMLButtonElement>('button.bh-active')?.focus({ preventScroll: true }));
});
onBeforeUnmount(() => {
    document.removeEventListener('click', onDocumentClick);
});

const choose = (condition: FilterCondition): void => {
    emit('select', condition);
    emit('close', true);
};
</script>

<template>
    <div ref="menu" class="bh-filter-menu" role="menu" :aria-label="label" @keydown="onKeydown">
        <div class="bh-filter-menu-list" @click.stop>
            <button
                v-for="condition in conditions"
                :key="condition"
                type="button"
                role="menuitemradio"
                :aria-checked="condition === active"
                :class="{ 'bh-active': condition === active }"
                @click="choose(condition)"
            >
                {{ labels[condition] }}
            </button>
        </div>
    </div>
</template>
