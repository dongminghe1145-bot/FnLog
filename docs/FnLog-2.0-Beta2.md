# FnLog 2.0 Beta 2

This public test build focuses on calculation accuracy, backup recovery and timer reliability. For everyday use, [FnLog 1.1](https://github.com/dongminghe1145-bot/FnLog/releases/tag/v1.1) remains the recommended release.

## Installation

Download **FnLog-2.0-Beta2-test.apk** for Android 6.0 or later. The APK uses a separate test certificate and application ID `com.logstudio.fnlog.b2test` (version code 31). It installs alongside the stable app and the previous test build. It cannot update either installation in place.

Keep your existing installation. Data stays separate. To transfer notes and handwriting from Beta 1, export an encrypted full backup and import it in Beta 2. A standard backup excludes both. Keep your password and the original backup.

## Changes since Beta 1

- The calculator and solver now interpret `log`, `ln` and `log2` consistently. The solver checks candidate roots against the original expression and displays domain restrictions.
- Linear and quadratic equations and small linear systems now use exact rational arithmetic where supported. The solver distinguishes identities, inconsistent systems and verified candidates.
- Improved checks for real antiderivatives, derivatives at sharp corners and finite two-sided limits.
- Backup imports now validate entries before writing. If an import is interrupted, FnLog attempts to restore the previous data at startup. Imported running timers resume in a paused state.
- Timers use elapsed time to handle changes to the system clock. Pomodoro sessions advance from the original deadline after time in the background.
- Oversized shared text now triggers a warning instead of being cut off. Switching languages preserves completed solver results.

## Testing and known limitations

- Automated checks covered 121 quadratic cases, four interface languages, backup round trips, interrupted imports and simulated timer state changes.
- Complex equations can have additional roots. Numerical checks can miss discontinuities or reject valid results.
- Android power management may delay reminders. Physical-device testing of background alerts, file selection and upgrade behavior is still pending.
- The offline HTML build supports browser use. Android notifications, quick settings and native file handling require the APK.

## Privacy

No account or telemetry is required. Only manual exchange-rate updates need network access. Personal handwriting samples and notes stay on the device unless you export them.

## Source and verification

The repository retains the stable application ID `com.mathlab.functionworkshop`. The test build changes the package and matching Android source and shortcut references before signing. No signing keys are distributed. Compare your downloads with `SHA256SUMS.txt`.

Log Studio
