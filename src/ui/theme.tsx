import React, { createContext, ReactNode, useContext, useMemo } from 'react'

export type InspectorThemeName = 'light' | 'dark'

export type InspectorTheme = {
  name: InspectorThemeName
  background: string
  appBar: string
  appBarText: string
  text: string
  textSecondary: string
  divider: string
  dialog: string
  ripple: string
}

const LIGHT_THEME: InspectorTheme = {
  name: 'light',
  background: '#fafafa',
  appBar: '#2196f3',
  appBarText: '#ffffff',
  text: '#212121',
  textSecondary: '#616161',
  divider: '#808e9b',
  dialog: '#ffffff',
  ripple: '#e0e0e0',
}

const DARK_THEME: InspectorTheme = {
  name: 'dark',
  background: '#121212',
  appBar: '#1f1f1f',
  appBarText: '#ffffff',
  text: '#ffffff',
  textSecondary: '#b0b0b0',
  divider: '#808e9b',
  dialog: '#242424',
  ripple: '#333333',
}

/** Light is the default; pass `'dark'` to opt in. */
export const getTheme = (theme: InspectorThemeName = 'light'): InspectorTheme =>
  theme === 'dark' ? DARK_THEME : LIGHT_THEME

const ThemeContext = createContext<InspectorTheme>(LIGHT_THEME)

export const InspectorThemeProvider = ({
  theme = 'light',
  children,
}: {
  theme?: InspectorThemeName
  children: ReactNode
}) => {
  const value = useMemo(() => getTheme(theme), [theme])

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export const useInspectorTheme = () => useContext(ThemeContext)
