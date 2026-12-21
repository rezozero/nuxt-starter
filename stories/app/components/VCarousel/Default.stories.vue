<script setup lang="ts">
import type { VCarousel } from '#components'

const numSlides = 10
const carousel = ref<InstanceType<typeof VCarousel> | null>(null)
</script>

<template>
    <NuxtStory>
        <div :class="$style.root">
            <VCarouselControls
                :class="$style.controls"
                :disabled-prev="!carousel?.canPrev"
                :disabled-next="!carousel?.canNext"
                :total-indexes="carousel?.snapCount"
                :current-index="carousel?.currentIndex"
                display-numbers
                @prev="carousel?.triggerPrev()"
                @next="carousel?.triggerNext()"
            />
            <VCarousel
                ref="carousel"
                aria-label="Story carousel"
                :list-class-name="$style.list"
            >
                <template #default="{ itemClass }">
                    <li
                        v-for="i in numSlides"
                        :key="i"
                        :class="[itemClass, $style.slide]"
                    >
                        Slide {{ i }}
                    </li>
                </template>
            </VCarousel>
        </div>
    </NuxtStory>
</template>

<style lang="scss" module>
.root {
    overflow: hidden;
    width: 100%;
    border: 1px solid #ccc;
}

.controls {
    padding: 10px var(--gutter);
}

.list {
    --v-carousel-list-padding: 20px var(--gutter);
    --v-carousel-list-scroll-padding: 0 var(--gutter);
}

.slide {
    --v-carousel-item-width: 400px;

    display: flex;
    height: 200px;
    align-items: center;
    justify-content: center;
    background-color: lightgray;
}
</style>
