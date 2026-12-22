<template>
    <NuxtStory>
        <NuxtStoryVariant title="start">
            <VCarouselProgress :progress="1 / 3" />
        </NuxtStoryVariant>
        <NuxtStoryVariant title="end">
            <VCarouselProgress :progress="1" />
        </NuxtStoryVariant>
    </NuxtStory>
</template>
