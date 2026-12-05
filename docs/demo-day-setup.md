# Demo day: iPad and laptop-connected TV

## Connect the two screens

1. Connect the laptop to the TV and open [Curio TV Stage](https://curio-design-system.zippycup4096.chatgpt.site/tv.html). Move that browser window onto the TV and use fullscreen.
2. On the iPad, open [Curio Character Setup](https://curio-design-system.zippycup4096.chatgpt.site/demo.html) in Safari.
3. Tap **TV not connected** (or **Demo controls → Connect TV**) and enter the eight-character code displayed on the TV.
4. Keep both pages open and connected to the internet. The iPad should show **TV connected**. The devices do not depend on the same browser or browser storage.

The session service relays stage, name, and the current composed character image. The TV follows setup progress and displays the image with the child's drawings. After the upward gesture finishes on the iPad, the character enters the TV frame from below.

## Use the camera

- Choose **Find my Character** and allow Safari's camera request.
- The app requests the rear camera where available, with no audio.
- Tap the object in the preview to select a rectangular photo area, then tap the capture button.
- Confirm the photo and draw on it. The captured photo and strokes remain together through naming and TV transfer.
- Live video stays on the iPad. Only the captured character image is relayed when paired.
- Use **Use demo image** if camera access is unavailable; **Use live camera** returns to the camera.

This is manual photo selection and cropping. AI object recognition, background removal, and character restyling remain separate, unconnected features. A real photo is never silently replaced with the prepared cup.

## Motion

- Swipe left or right through onboarding. Next buttons use the same sliding transition. The last onboarding page can also swipe forward into character setup.
- Confetti bursts outward on reveal and settles into its original Figma composition.
- Sending the character moves it beyond the iPad frame; a paired TV animates its entrance from below.
- Motion is disabled when the device requests reduced motion.

## Session access and cleanup

TV creates a random eight-character pairing code. Joining exchanges that code for an iPad write token; TV has a separate read token. Tokens stay in session storage, are sent in authorization headers, and are stored only as hashes on the relay. Anonymous readers cannot retrieve a room's character data merely by knowing its code. A code can pair one iPad.

Sessions become inaccessible after two hours. An expired session's stored records are removed when it is next accessed; expiration alone is not a background deletion job. Choose **End session** to delete the session's shared character data when a rehearsal or demo ends. Closing a tab alone does not delete it.

Frontend and relay are separate Sites: the existing static site contains the interface, and `sync-server/` contains the small R2-backed relay. `src/runtime-config.js` identifies its endpoint. No AI API keys are involved.

## Validation

Automated tests cover camera crop coordinates, rear-camera/no-audio constraints, releasing a late camera permission result, paired read/write permissions, exclusive pairing, expiry, cleanup, invalid inputs, and size limits. Browser verification covers onboarding swipe direction, CSS slide/confetti animations, pairing two independent tabs through the deployed relay, name updates, and iPad-to-TV entrance.

The physical iPad camera, Safari permission behavior, laptop video output, and venue internet should be rehearsed on the actual devices. Those hardware conditions cannot be established by desktop browser and unit tests.
