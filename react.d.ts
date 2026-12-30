import type { CanvasHTMLAttributes, ForwardRefExoticComponent, RefAttributes } from 'react';
import type { LoaderOptions } from './core.js';

export type AgentLoaderProps = LoaderOptions &
  Omit<CanvasHTMLAttributes<HTMLCanvasElement>, keyof LoaderOptions | 'width' | 'height'>;

export declare const AgentLoader: ForwardRefExoticComponent<
  AgentLoaderProps & RefAttributes<HTMLCanvasElement>
>;
export default AgentLoader;
