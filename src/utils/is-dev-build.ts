/** Reads `__DEV__` without depending on the global being declared. */
export const isDevBuild = (): boolean => {
  const { __DEV__: devFlag } = globalThis as { __DEV__?: boolean }

  return devFlag === true
}
