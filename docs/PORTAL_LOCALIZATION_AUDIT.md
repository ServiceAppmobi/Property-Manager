# Portal localization audit

**Branch:** `feature/complete-console-localization`  
**Source examined:** `Portal+Zarzadcy+Nieruchomosci+Konsola.tar.gz` (recovered Portal source)  
**Audit date:** 2026-12-30

## Confirmed state

- The Portal currently declares six UI languages: Polish, Portuguese, English, Spanish, German and French.
- The language selector displays a flag, language name and country name.
- The selected language is detected from the browser locale on first use and persisted in local storage; a saved manual selection takes precedence.
- The existing translation dictionary is incomplete. It translates a limited set of navigation labels and common actions only.
- The recovered archive contains only `App.tsx` and `index.css`; it does not contain `package.json`, a lockfile, TypeScript configuration, build configuration, or test configuration.

## Static text inventory

A scan of the recovered `App.tsx` found **672 JSX text segments**, representing **495 distinct candidate text strings** before filtering dynamic expressions and markup entities. This confirms that the current dictionary is not sufficient to claim full-screen localization.

The remaining text is spread across the Portal's operational areas, including:
- Dashboard and financial reporting
- Payments, payment types and tenant balances
- Shared-area reservations, availability and maintenance blocks
- Announcements and information
- Cases / service requests
- Contacts, apartments and board management
- Calendar and video conferences
- Documents, signatures and file management
- Pool, gym and other community modules
- Chat, voting and meeting protocols
- Security, guests, QR access and parcels
- AI receptionist and service ordering
- Account, financial, communication and mobile-app settings

## Release blockers

1. **Full translation is not complete.** The current source still contains many hard-coded Polish and English labels, descriptions, notifications, form prompts and seeded content. The language selector alone does not localize those strings.
2. **A trustworthy translation pass is required.** Dynamic labels, stored user content, seeded examples, date/number formatting and backend error messages must be treated separately; blindly replacing strings could alter data or behavior.
3. **Build verification is blocked.** The recovered source package lacks the project manifest and build configuration. A successful GitHub Actions patch job is not a TypeScript or production build.
4. **No production deployment has been performed.**

## Next implementation sequence

1. Recover or add the complete Portal project structure and dependencies so the application can be built and tested.
2. Extract all UI copy into typed translation resources for all six languages.
3. Replace hard-coded UI copy in each module with translation keys, preserving user-generated content and API values.
4. Add automated checks for missing keys, fallback-to-Polish strings, and locale formatting.
5. Run the actual production build and module-level smoke tests before requesting release approval.

This audit intentionally does not mark the Portal as fully localized or build-verified.
