'use strict';
/**
 * Plugin do Expo para o Health Connect. Substitui o de react-native-health-connect, em que o toque na política
 * de privacidade só abre o app: aqui ele abre o endereço da política no navegador.
 * Uso em app.json: ["@appfactory/steps/plugin", {"policy": "https://..."}]
 */
const fs=require('node:fs');
const path=require('node:path');
const {AndroidConfig,withAndroidManifest,withDangerousMod}=require('expo/config-plugins');
const PACKAGE='com.appfactory.steps',NAME=PACKAGE+'.PrivacyPolicyActivity',ALIAS='ViewPermissionUsageActivity';
const named=name=>({$:{'android:name':name}});
const source=url=>`package ${PACKAGE}

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.os.Bundle

/** Gerado por packages/steps/plugin.js. */
class PrivacyPolicyActivity : Activity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    try {
      startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("${url}")))
    } catch (e: ActivityNotFoundException) {
      // Sem navegador, abre o app, que também tem a política em Ajustes.
      packageManager.getLaunchIntentForPackage(packageName)?.let { startActivity(it) }
    }
    finish()
  }
}
`;
function addToManifest(manifest){
  const app=AndroidConfig.Manifest.getMainApplicationOrThrow(manifest);
  app.activity=(app.activity??[]).filter(a=>a.$['android:name']!==NAME);
  app['activity-alias']=(app['activity-alias']??[]).filter(a=>a.$['android:name']!==ALIAS);
  // Até o Android 13.
  app.activity.push({$:{'android:name':NAME,'android:exported':'true','android:excludeFromRecents':'true','android:theme':'@android:style/Theme.NoDisplay'},'intent-filter':[{action:[named('androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE')]}]});
  // Do Android 14 em diante.
  app['activity-alias'].push({$:{'android:name':ALIAS,'android:exported':'true','android:targetActivity':NAME,'android:permission':'android.permission.START_VIEW_PERMISSION_USAGE'},'intent-filter':[{action:[named('android.intent.action.VIEW_PERMISSION_USAGE')],category:[named('android.intent.category.HEALTH_PERMISSIONS')]}]});
  return manifest;
}
function withSteps(config,{policy}={}){
  if(!/^https:\/\/[\w./~-]+$/.test(policy??''))throw new Error('@appfactory/steps/plugin: informe em "policy" o endereço https da política de privacidade.');
  config=withAndroidManifest(config,c=>{addToManifest(c.modResults);return c;});
  return withDangerousMod(config,['android',c=>{
    const dir=path.join(c.modRequest.platformProjectRoot,'app/src/main/java',...PACKAGE.split('.'));
    fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'PrivacyPolicyActivity.kt'),source(policy));
    return c;
  }]);
}
module.exports=withSteps;
module.exports.addToManifest=addToManifest;
