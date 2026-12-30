import type { CanvasHTMLAttributes, DefineComponent } from 'vue';
import type { LoaderOptions } from './core.js';

export type AgentLoaderProps = LoaderOptions &
  Omit<CanvasHTMLAttributes, keyof LoaderOptions | 'width' | 'height'>;

export declare const AgentLoader: DefineComponent<AgentLoaderProps>;
export default AgentLoader;
