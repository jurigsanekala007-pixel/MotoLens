# MotoLens UI/UX Design Direction

Status: direction for implementation, not a replacement for the product spec.
Sources: design.md (MotorAI UI/UX spec), AGENTS.md (architecture notes), antislop skill set (filter).

This document records the design direction for the MotoLens SPA. Every major decision has a one-line reason.

## 1. Design Read

Reading this as: a motorcycle diagnostic assistant single-page app in Indonesian, for owners and mechanics at a workshop, with a workshop-precision visual language, dial ENERGY 2 / RHYTHM 2 / MOTION 2.

Reason ENERGY 2: the product is data-dense and safety-critical, so the visual language stays calm while one accent marks attention. Reason RHYTHM 2: screens differ by purpose, so section composition varies between the workspace, dashboard, and knowledge screens. Reason MOTION 2: motion is limited to state changes such as view mode switches, modal and bottom sheet transitions, and tab switches, with no looping animation.

## 2. Open questions

- design.md section 7.9 requires a specific visual asset label for AI illustrations. The exact label string is recorded in design.md. The antislop R-02 rule forbids em dashes in output text. The label text must be confirmed before this direction is applied to code.
- Dark mode is deferred by design.md section 15. No theme toggle is shipped until the light mode is stable.

## 3. Visual identity

Palette: tokens from design.md section 16.

Core palette: neutral base, brand blue, teal primary, orange accent, and status colors for success, warning, and danger.

Rules:
- Status is never conveyed by color alone. Each status also has text and an icon.
- Red is used only for danger, failure, or destructive action.
- Green is not used to say a vehicle is safe unless the system has enough evidence from a check.
- Orange is an accent for action and attention, not a status color.
- No gradient, no glow, no glassmorphism, no background grid. The design.md section 4.1 character is clean, calm, and easy to scan.
- Cards use border and surface difference for hierarchy. Shadow is used sparingly as an elevation marker, not as a default.

Typography: one sans family, Inter or the system sans. Roles and sizes follow design.md section 4.3. Line height for body text is 1.45 to 1.65. Numbers in tables use tabular figures.

Radii: card 14 to 18 px, button 10 to 12 px, input 10 to 12 px, badge 999 px.

Spacing: base unit is 4 px.

Identity motif: the product name and a small status treatment for each safety level. No generic AI icons, no emoji in UI text.

## 4. Layout decisions

Shell:
- One top bar with the product name, the current section, the visual mode controls, and the audience mode switch.
- Mobile keeps a bottom navigation for the primary destinations. Labels and icons are shown together.
- The workspace keeps the visual canvas and the diagnostic drawer side by side on desktop, and stacks them on mobile.
- Every screen has one primary action. Secondary actions are visually quieter.

Screens and section composition:
- Dashboard: content first, next action first.
- Workspace: visual and diagnosis areas, with the safety banner before any repair or hypothesis list.
- Results: decision first, detail second.
- Knowledge: list first, detail on selection.

Each screen has empty, loading, and error states. Empty states explain why the view is empty and give one next action. Loading states name what is loading.

## 5. Microcopy rules

Follow design.md section 11. Use clear Indonesian. One instruction per action. The same term for the same concept across the app. Distinguish doubt, indication, measured result, and confirmed. Do not use fear without a clear reason. No buzzwords such as AI Powered, Seamless, Revolutionary, Cutting Edge. No fake statistics, no fabricated testimonials. CTAs are specific to the action.

## 6. Motion rules

Use light motion only for state changes. Recommended durations: hover and focus 100 to 150 ms, button press 100 to 150 ms, tab or segmented control 150 to 200 ms, bottom sheet 200 to 260 ms, modal 180 to 240 ms. Honor prefers-reduced-motion. No looping animation for danger status.

## 7. Accessibility rules

Target WCAG 2.2 AA. Every interactive element is reachable and operable by keyboard. Every focused element has a visible focus indicator. Dialogs manage focus and return it on close. Images have alt text. Text contrast meets 4.5 to 1 for normal text and 3 to 1 for large text. Layout holds at 320 px. Touch targets are at least 44 by 44 px, with primary actions at least 48 by 48 px.

## 8. Implementation notes

- Create design tokens in one CSS source. Components use the tokens instead of hard-coded hex values.
- Build the base components from design.md section 8.1 before complex screens.
- The 14 diagnostic and safety tests must keep passing.
- TypeScript must show no new errors beyond the known pre-existing errors in server.ts and KnowledgeHubView.tsx.
