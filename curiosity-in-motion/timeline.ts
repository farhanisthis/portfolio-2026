import { clamp, ease } from '../interaction-lab/physics'

export const playgroundEnd = .49
export const projectStart = .55
export const projectProgress = (scroll: number) => clamp((scroll-projectStart)/(1-projectStart))
export const playgroundProgress = (scroll: number) => clamp(scroll/playgroundEnd)
export const projectTitle = (progress: number) => ease((progress-.045)/.18)
export const projectArrival = (progress: number) => ease((progress-.75)/.17)
export const clipmeTech = {
  react: 'React renders the room and its clipboard controls.',
  nodejs: 'Node.js runs the server that connects the rooms and browser clients.',
  express: 'Express handles the room and clipboard API routes.',
} as const

export type ClipMeTech = keyof typeof clipmeTech

export function usesClipMeTechnology(id: string): id is ClipMeTech {
  return Object.hasOwn(clipmeTech,id)
}
