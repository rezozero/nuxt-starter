<script setup lang="ts">
const numSlides = 10
const index = ref(0)
</script>

<template>
    <NuxtStory>
        <div :class="$style.root">
            <VCarousel
                v-model:index="index"
                aria-label="Story carousel"
                :list-class-name="$style.list"
            >
                <template #controls="{ snapCount }">
                    <VCarouselControls
                        v-model="index"
                        :class="$style.controls"
                        :snap-count="snapCount"
                        display-numbers
                    />
                </template>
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
            <button
                type="button"
                @click="index = numSlides - 1"
            >
                Go to the last slide (index {{ index }})
            </button>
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
