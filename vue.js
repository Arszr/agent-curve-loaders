import { defineComponent, h, onBeforeUnmount, onMounted, onUpdated, ref } from 'vue';
import { createLoader } from './core.js';

export const AgentLoader = defineComponent({
  name: 'AgentLoader',
  inheritAttrs: false,
  props: {
    curve: String,
    state: String,
    size: { type: Number, default: 32 },
    color: String,
    gradient: Object,
    speed: Number,
    paused: Boolean,
    label: String,
  },
  setup(props, { attrs }) {
    const canvas = ref(null);
    let instance;
    const name = () => props.label ?? attrs['aria-label'];
    const options = () => ({ ...props, label: name() });

    onMounted(() => { instance = createLoader(canvas.value, options()); });
    onUpdated(() => { instance.update(options()); });
    onBeforeUnmount(() => { instance?.destroy(); });

    return () => h('canvas', {
      ...attrs,
      ref: canvas,
      width: props.size,
      height: props.size,
      role: name() ? 'img' : undefined,
      'aria-label': name() || undefined,
      'aria-hidden': name() ? undefined : 'true',
    });
  },
});

export default AgentLoader;
