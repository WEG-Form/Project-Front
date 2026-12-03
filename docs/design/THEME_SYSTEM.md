# Theme system

| Semantic token     | Light     | Dark      |
| ------------------ | --------- | --------- |
| Background         | `#F5F7FA` | `#0D141D` |
| Surface            | `#FFFFFF` | `#151F2B` |
| Elevated surface   | `#FFFFFF` | `#1C2938` |
| Foreground         | `#202B38` | `#E8EFF7` |
| Muted foreground   | `#50647B` | `#A0B0C3` |
| Primary            | `#00579D` | `#4DA8F0` |
| Primary foreground | `#FFFFFF` | `#071523` |
| Border             | `#DCE3EB` | `#2B3B4D` |
| Hover              | `#EEF3F8` | `#203247` |
| Selected           | `#EAF4FC` | `#173650` |
| Success            | `#176A47` | `#68D7A3` |
| Warning            | `#86530F` | `#F4BF69` |
| Danger             | `#AD263C` | `#FF879D` |
| Info               | `#00579D` | `#79BDF5` |
| Viewer             | `#E5EDF5` | `#111923` |

The head bootstrap resolves `form.theme` and `form.locale` before the initial UI render. System mode tracks `prefers-color-scheme`. Explicit modes override it. With unavailable storage, changes last for the current session. Components share semantic tokens with Tailwind and the browser's `color-scheme`.

The viewport changes grid, backdrop and ambient intensity. Selection uses an outline around the chosen mesh. The geometry, base materials, OrbitControls and selected state persist during theme changes. Use a minimum 4.5:1 for normal text and 3:1 for large text and essential non-text indicators. See the browser tests for startup, automatic changes, selected state and accessibility.
