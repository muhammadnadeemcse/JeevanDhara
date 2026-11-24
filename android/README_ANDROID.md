# JeevanDhara Android Application Setup Guide 📱

Follow these simple steps to run the JeevanDhara Android Application in Android Studio:

### Step 1: Open Android Studio
1. Click **New Project** -> Select **Empty Views Activity** (or **Empty Activity**).
2. Name: `JeevanDhara`
3. Package name: `org.vemana.jeevandhara`
4. Language: **Kotlin**
5. Minimum SDK: **API 24 (Android 7.0)** or higher.

### Step 2: Copy the Source Files
- Replace `app/src/main/AndroidManifest.xml` with [AndroidManifest.xml](file:///C:/Users/Mohammed%20Nadeem/.gemini/antigravity/scratch/jeevandhara/android/AndroidManifest.xml).
- Replace `app/src/main/res/layout/activity_main.xml` with [activity_main.xml](file:///C:/Users/Mohammed%20Nadeem/.gemini/antigravity/scratch/jeevandhara/android/activity_main.xml).
- Replace `app/src/main/java/org/vemana/jeevandhara/MainActivity.kt` with [MainActivity.kt](file:///C:/Users/Mohammed%20Nadeem/.gemini/antigravity/scratch/jeevandhara/android/MainActivity.kt).

### Step 3: IP Address Configuration for Emulator vs Real Mobile Phone
In `MainActivity.kt`:
- **If testing in Android Studio Emulator**:
  Keep:
  ```kotlin
  private val SERVER_URL = "http://10.0.2.2:5000"
  ```
  *(In Android emulators, `10.0.2.2` is the special alias to your laptop's `localhost`!)*

- **If testing on your Physical Android Phone over Wi-Fi**:
  1. Make sure your phone and laptop are connected to the same Wi-Fi.
  2. Find your laptop IP by running `ipconfig` in cmd (e.g., `192.168.1.15`).
  3. Update:
  ```kotlin
  private val SERVER_URL = "http://192.168.1.15:5000"
  ```

### Step 4: Run the App
Click the green **▶ Play** button in Android Studio. The app will launch, connect to the JeevanDhara backend, and let you search blood, view live hospital inventory, and receive simulated emergency broadcast alerts!
