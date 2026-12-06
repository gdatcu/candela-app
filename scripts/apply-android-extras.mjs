import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const EXTRAS_DIR = path.join(ROOT, 'android-extras');
const ANDROID_MAIN = path.join(ROOT, 'android', 'app', 'src', 'main');

function copyRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      copyRecursive(path.join(src, entry), path.join(dest, entry));
    }
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

if (!fs.existsSync(ANDROID_MAIN)) {
  console.error('android/app/src/main not found. Run `npx cap add android` first.');
  process.exit(1);
}

// 1. Copy Java classes and XML resources from android-extras/
copyRecursive(EXTRAS_DIR, ANDROID_MAIN);
console.log('✓ Copied android-extras/ into android/app/src/main/');

// 2. Register CandelaWidgetPlugin in MainActivity.java
const mainActivityPath = path.join(
  ANDROID_MAIN,
  'java',
  'eu',
  'qualiadept',
  'candela',
  'MainActivity.java'
);

if (fs.existsSync(mainActivityPath)) {
  let javaSrc = fs.readFileSync(mainActivityPath, 'utf8');
  if (!javaSrc.includes('CandelaWidgetPlugin.class')) {
    javaSrc = `package eu.qualiadept.candela;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(CandelaWidgetPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
`;
    fs.writeFileSync(mainActivityPath, javaSrc, 'utf8');
    console.log('✓ Registered CandelaWidgetPlugin in MainActivity.java');
  }
}

// 3. Register CandelaWidgetProvider receiver in AndroidManifest.xml
const manifestPath = path.join(ANDROID_MAIN, 'AndroidManifest.xml');
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, 'utf8');
  if (!manifest.includes('CandelaWidgetProvider')) {
    const receiverBlock = `
        <receiver
            android:name=".CandelaWidgetProvider"
            android:exported="true"
            android:label="Rânduiala · Calendar Ortodox">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data
                android:name="android.appwidget.provider"
                android:resource="@xml/candela_widget_info" />
        </receiver>
    </application>`;
    manifest = manifest.replace('</application>', receiverBlock);
    fs.writeFileSync(manifestPath, manifest, 'utf8');
    console.log('✓ Registered CandelaWidgetProvider in AndroidManifest.xml');
  }
}
