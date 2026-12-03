import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import type { JsonSchemaExtended } from '~~/types/json-schema'

vi.mock('~/components/VFormFieldset.vue', () => ({ default: { name: 'VFormFieldset' } }))

type VNodeStub = { type: unknown, props: Record<string, unknown> }

const InputStub = { name: 'InputStub' }

type CreateFormChildren = typeof import('~/utils/form/create-form-children').default
let createFormChildren: CreateFormChildren

beforeAll(async () => {
    // Nuxt auto-imports, used by the module at load time
    vi.stubGlobal('h', (type: unknown, props: Record<string, unknown>): VNodeStub => ({ type, props }))
    vi.stubGlobal('defineAsyncComponent', (loader: unknown) => ({ loader }))
    vi.stubGlobal('useRoadizFormCaptcha', () => ({ enabled: { value: false } }))
    createFormChildren = (await import('~/utils/form/create-form-children')).default
})

afterAll(() => vi.unstubAllGlobals())

function renderField(schema: JsonSchemaExtended) {
    const emit = vi.fn()
    const children = createFormChildren(
        { schema: { type: 'object', properties: { field: schema } } } as never,
        emit,
        { input: InputStub },
    ) as unknown as VNodeStub[]

    return { props: children[0]!.props, emit }
}

describe('createFormChildren input type', () => {
    it('renders a string property as a text input', () => {
        const { props } = renderField({ type: 'string' } as JsonSchemaExtended)

        expect(props.type).toBe('text')
    })

    it('renders a number property as a number input accepting decimals', () => {
        const { props, emit } = renderField({ type: 'number' } as JsonSchemaExtended)

        expect(props.type).toBe('number')
        expect(props.step).toBe('any')

        ;(props['onUpdate:modelValue'] as (value: string) => void)('12.5')
        expect(emit).toHaveBeenCalledWith('update:modelValue', { field: 12.5 })
    })

    it('keeps an integer property as a number input with a whole step', () => {
        const { props } = renderField({ type: 'integer' } as JsonSchemaExtended)

        expect(props.type).toBe('number')
        expect(props.step).toBe('1')
    })

    it('keeps the explicit widget as the input type', () => {
        for (const widget of ['email', 'tel', 'url', 'date']) {
            const { props } = renderField({ type: 'string', widget } as JsonSchemaExtended)

            expect(props.type).toBe(widget)
        }
    })

    it('renders a boolean property as a checkbox', () => {
        const { props } = renderField({ type: 'boolean' } as JsonSchemaExtended)

        expect(props.type).toBe('checkbox')
    })
})
