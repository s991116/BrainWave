# 04 – PWA and offline specification

## 1. PWA requirements

The application must be an installable Progressive Web App.

- Serve over HTTPS in production.
- Provide a valid web app manifest.
- Provide appropriate application icons.
- Use standalone display mode.
- Register a service worker.
- Cache the application shell and required static resources.
- Support offline gameplay after the app has been loaded and cached.
- Preserve local game data across app updates.

## 2. Manifest example

File: `public/manifest.webmanifest`

```json
{
  "name": "Wavelength",
  "short_name": "Wavelength",
  "description": "A social team guessing game",
  "start_url": "/",
  "scope": "/",
  "display": "standalone",
  "orientation": "portrait",
  "theme_color": "#111827",
  "background_color": "#111827",
  "icons": [
    {
      "src": "/icons/icon-192.png",
      "sizes": "192x192",
      "type": "image/png"
    },
    {
      "src": "/icons/icon-512.png",
      "sizes": "512x512",
      "type": "image/png"
    },
    {
      "src": "/icons/apple-touch-icon.png",
      "sizes": "180x180",
      "type": "image/png"
    }
  ]
}
```

Use valid, original app icons. Verify the manifest path and icon paths in the final build.

## 3. Installation behaviour

### Android

- Support browser installation when the browser considers the PWA installable.
- Show an install action only when the relevant browser event is available.
- Do not show a non-functional install button.
- The app must also work if the user chooses not to install it.

### iOS

- Support installation through Safari's Share menu and "Add to Home Screen".
- Provide a short, contextual instruction if the app detects that it is not running in standalone mode.
- Do not assume the Android `beforeinstallprompt` event is available on iOS.

## 4. Offline behaviour

After the first successful load and caching:

- The app shell must load offline.
- Game setup must work offline.
- Spectrum content must be bundled or cached locally.
- All game phases must work offline.
- Game state must be stored locally.
- No gameplay action may require a network request.
- Do not load essential fonts, images or scripts from third-party CDNs at runtime.

The first visit cannot be guaranteed to work offline before required resources have been downloaded and cached. Explain this in the app's offline status if appropriate.

## 5. Service worker and cache strategy

Use `vite-plugin-pwa` with Workbox.

Recommended strategy:

- Precache the application shell and versioned build assets.
- Cache locally bundled spectrum content as part of the application build.
- Avoid caching sensitive or transient gameplay API responses; the MVP has no gameplay API.
- Use an update strategy that does not destroy IndexedDB data.
- Inform the user when an update is ready if activation requires a reload.
- Never silently interrupt an active round with a reload.

## 6. Local storage

Use IndexedDB for structured game data. Use Cache Storage for application resources through the service worker.

Do not use `localStorage` as the primary store for the full game state.

Persist:
- Team and player setup.
- Current game lifecycle and round state.
- Active team and round number.
- Spectrum card identifier.
- Hidden target centre and width.
- Clue.
- Guess position.
- Opponent direction selection.
- Round scoring and whether it has been committed.
- Pause / resume information.
- Schema version and timestamps.

## 7. PWA Gherkin acceptance criteria

```gherkin
Feature: Progressive Web App

  Scenario: Open application in mobile browser
    Given the application is hosted over HTTPS
    When the user opens it in a supported mobile browser
    Then the mobile interface loads
    And the app manifest is available
    And the service worker can be registered

  Scenario: Install on Android
    Given the application meets the browser's PWA installation criteria
    When the user installs the application
    Then an application icon is added to the home screen
    And the app launches in standalone mode

  Scenario: Install on iOS
    Given the user opens the application in Safari
    When the user uses Add to Home Screen
    Then the application can be launched from the home screen
    And it launches in standalone mode where supported

  Scenario: Launch offline after caching
    Given the app has previously loaded and cached required resources
    And the device is offline
    When the user launches the app
    Then the application shell loads
    And the user can start or resume a local game

  Scenario: Play offline
    Given the application is available offline
    When the user plays a round
    Then all game phases work without a network connection
    And game state is saved locally

  Scenario: Restore after restart
    Given a game has been persisted
    When the application is closed and reopened
    Then the saved game can be restored
    And the current round is not reset

  Scenario: Preserve data during update
    Given a new application version is available
    When the new version is installed
    Then existing IndexedDB game data is preserved
    And the app does not silently discard an active game

  Scenario: Handle persistence failure
    Given the app cannot write to local storage
    When a game state change occurs
    Then the user is informed that the save failed
    And the app does not report the save as successful
```

## 8. Mobile UX requirements

- Design for portrait first.
- Keep primary actions within comfortable thumb reach where possible.
- Use large touch targets.
- Use pointer/touch interaction for the spectrum marker.
- Prevent page scrolling while the user is dragging the marker, without disabling normal page navigation elsewhere.
- Respect safe areas using CSS `env(safe-area-inset-*)`.
- Keep the game state intact when the app is backgrounded.
- Do not depend on the screen remaining awake; if a wake-lock feature is added, treat it as optional and handle unsupported browsers.

## 9. PWA testing checklist

- [ ] Manifest is valid.
- [ ] Icons load at all declared sizes.
- [ ] HTTPS production deployment works.
- [ ] Service worker registers successfully.
- [ ] App launches in standalone mode after installation.
- [ ] Offline launch works after initial caching.
- [ ] Offline game can be created and completed.
- [ ] Refresh restores the current round.
- [ ] Browser/app restart restores the current round.
- [ ] Update does not erase IndexedDB.
- [ ] iOS Safari installation instructions are accurate.
- [ ] Android installation flow works where supported.
- [ ] Safe areas and touch controls work on real devices.
