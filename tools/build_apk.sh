#!/bin/zsh
# Сборка MC HUB.apk без Gradle: aapt2 + javac + d8 + apksigner из Android SDK, что ставится вместе с Unity.
set -e
HERE=${0:A:h:h}
U=$(ls -d /Applications/Unity/Hub/Editor/*/PlaybackEngines/AndroidPlayer | tail -1)
SDK=$U/SDK
BT=$(ls -d $SDK/build-tools/* | tail -1)
AJ=$SDK/platforms/android-34/android.jar
export JAVA_HOME=$U/OpenJDK
export PATH=$JAVA_HOME/bin:$PATH
VER=$(grep -m1 "MC.VERSION" $HERE/web/js/util.js | sed -E "s/.*'([0-9.]+)'.*/\1/")
IFS=. read MA MI PA <<< "$VER"
CODE=$((MA * 10000 + MI * 100 + PA))
KS=$HERE/keys/mchub.keystore
PROPS=$HERE/keys/keystore.properties
if [ ! -f $KS ]; then
  mkdir -p $HERE/keys
  PASS=$(LC_ALL=C tr -dc 'A-Za-z0-9' < /dev/urandom | head -c 24)
  keytool -genkeypair -keystore $KS -alias mchub -keyalg RSA -keysize 2048 -validity 36500 \
    -storepass $PASS -keypass $PASS -dname "CN=MC HUB, O=vamshopkz" >/dev/null
  printf 'storePassword=%s\nkeyAlias=mchub\n' "$PASS" > $PROPS
  echo "Создан ключ подписи $KS (не терять — без него обновления не встанут поверх)"
fi
PASS=$(grep storePassword $PROPS | cut -d= -f2)
B=$HERE/build/apk
rm -rf $B && mkdir -p $B/gen $B/classes $B/dex $B/assets
cp -R $HERE/web $B/assets/www && rm -f $B/assets/www/_*.js
# в приложении файлы лежат внутри APK — метки версии ?v=... убираем
sed -i "" -E "s/\?v=[A-Za-z0-9.]+//g" $B/assets/www/index.html
$BT/aapt2 compile --dir $HERE/android/res -o $B/res.zip
$BT/aapt2 link -o $B/base.apk -I $AJ --manifest $HERE/android/AndroidManifest.xml -A $B/assets \
  -R $B/res.zip --java $B/gen --min-sdk-version 24 --target-sdk-version 34 \
  --version-code $CODE --version-name $VER --auto-add-overlay
javac -nowarn -Xlint:-options -source 8 -target 8 -bootclasspath $AJ -cp $AJ -d $B/classes \
  $B/gen/com/vamshopkz/mchub/R.java $HERE/android/src/com/vamshopkz/mchub/*.java
$BT/d8 --lib $AJ --min-api 24 --output $B/dex $(find $B/classes -name '*.class')
cp $B/base.apk $B/unsigned.apk
(cd $B/dex && zip -q -j ../unsigned.apk classes.dex)
$BT/zipalign -f -p 4 $B/unsigned.apk $B/aligned.apk
mkdir -p $HERE/build
$BT/apksigner sign --ks $KS --ks-key-alias mchub --ks-pass pass:$PASS --key-pass pass:$PASS --out $HERE/build/MCHub.apk $B/aligned.apk
$BT/apksigner verify $HERE/build/MCHub.apk
ls -la $HERE/build/MCHub.apk
echo "APK $VER ($CODE) готов: $HERE/build/MCHub.apk"
