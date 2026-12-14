# Pause the game during dialogue

Pausing with `SetGamePaused` stops `Tick`, which also stops your dialogue widget's
animations. Two options:

**Option A — pause everything (cutscenes):**
```cpp
UGameplayStatics::SetGamePaused(this, true);
// widget must be marked "Play when paused" — UMG does this by default
```

**Option B — don't pause, just stop player input (recommended for conversations):**
```cpp
PC->SetIgnoreMoveInput(true);
PC->SetIgnoreLookInput(true);
```
NPCs keep breathing, ambient audio keeps playing, and the scene stays alive.

**Recommendation:** Option B for dialogue, Option A only for scripted cinematic
sequences where you need the whole world to freeze.
