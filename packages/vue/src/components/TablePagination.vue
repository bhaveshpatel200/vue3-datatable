<script setup lang="ts">
import { computed } from 'vue';
import { useTableContext } from '../context';
import { formatMessage } from '../messages';
import IconPageArrow from './icons/IconPageArrow.vue';

defineProps<{ loading: boolean; pageSizeOptions: readonly number[]; showPageSize: boolean; showNumbers: boolean; showFirstPage: boolean; showLastPage: boolean }>();
defineSlots<{ 'first-arrow'?: () => unknown; 'previous-arrow'?: () => unknown; 'next-arrow'?: () => unknown; 'last-arrow'?: () => unknown }>();
const { table, view, messages } = useTableContext();

const info = computed(() => view.pagination.value);
const summary = computed(() => formatMessage(messages.value.paginationInfo, info.value.start, info.value.end, view.totalRows.value));
const atStart = computed(() => info.value.page <= 1);
const atEnd = computed(() => info.value.page >= info.value.maxPage);
const goTo = (page: number): void => {
    table.setPage(page, 'user');
};
const onPageSize = (event: Event): void => {
    table.setPageSize(Number((event.target as HTMLSelectElement).value), 'user');
};
</script>

<template>
    <div class="bh-pagination" :class="{ 'bh-loading': loading }">
        <div class="bh-pagination-inner">
            <div class="bh-pagination-info">
                <span class="bh-pagination-text">{{ summary }}</span>
                <select v-if="showPageSize" class="bh-pagesize" :value="info.pageSize" :aria-label="messages.pageSize" @change="onPageSize">
                    <option v-for="option in pageSizeOptions" :key="option" :value="option">{{ option }}</option>
                </select>
            </div>

            <div class="bh-pagination-number" role="navigation" :aria-label="messages.pagination">
                <button
                    v-if="showFirstPage"
                    type="button"
                    class="bh-page-item bh-first-page"
                    :class="{ 'bh-disabled': atStart }"
                    :aria-disabled="atStart"
                    :aria-label="messages.firstPage"
                    @click="goTo(1)"
                >
                    <slot name="first-arrow"><IconPageArrow direction="first" /></slot>
                </button>
                <button
                    type="button"
                    class="bh-page-item bh-previous-page"
                    :class="{ 'bh-disabled': atStart }"
                    :aria-disabled="atStart"
                    :aria-label="messages.previousPage"
                    @click="goTo(info.page - 1)"
                >
                    <slot name="previous-arrow"><IconPageArrow direction="previous" /></slot>
                </button>
                <template v-if="showNumbers">
                    <button
                        v-for="page in info.pages"
                        :key="page"
                        type="button"
                        class="bh-page-item"
                        :class="{ 'bh-disabled': page === info.page, 'bh-active': page === info.page }"
                        :aria-label="formatMessage(messages.page, page)"
                        :aria-current="page === info.page ? 'page' : undefined"
                        @click="goTo(page)"
                    >
                        {{ page }}
                    </button>
                </template>
                <button type="button" class="bh-page-item bh-next-page" :class="{ 'bh-disabled': atEnd }" :aria-disabled="atEnd" :aria-label="messages.nextPage" @click="goTo(info.page + 1)">
                    <slot name="next-arrow"><IconPageArrow direction="next" /></slot>
                </button>
                <button
                    v-if="showLastPage"
                    type="button"
                    class="bh-page-item bh-last-page"
                    :class="{ 'bh-disabled': atEnd }"
                    :aria-disabled="atEnd"
                    :aria-label="messages.lastPage"
                    @click="goTo(info.maxPage)"
                >
                    <slot name="last-arrow"><IconPageArrow direction="last" /></slot>
                </button>
            </div>
        </div>
    </div>
</template>
