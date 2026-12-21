Glide for Windows
=================

https://glide-pc-remote-v84.victoriouspine128.chatgpt.site

Windows 10/11 | Chrome or Edge on PC | A current mobile browser
Use a trusted Wi-Fi network that allows devices to communicate directly.
Internet is needed to pair. No account is required.
GitHub Pages version: https://jilani2010.github.io/Glide/

Quick start
-----------
1. In Windows, right-click Glide-Windows.zip, choose Extract All, then open
   the extracted folder. Review Glide.cs and Start Glide.cmd before running.
2. Double-click Start Glide.cmd as a regular user. The script uses Windows'
   .NET Framework 4 compiler to build Glide.exe in this folder, then opens it.
   Neither file is digitally signed. If a policy blocks them, use screen-only
   sharing or ask your PC administrator. Leave security settings enabled.
3. Click Open Glide website. On the PC choose This PC. On the phone scan the
   QR using the camera or open the site, choose Phone and enter the six digits.
4. Check the new four digits on both devices. Only approve your own phone.
   On the PC choose Approve & share screen and select the main entire display
   for accurate tap-to-click. You can also pair without video.
5. Click Enable controls on the PC page. If the browser asks for local network
   access, approve only on this exact Glide site. In the Glide for Windows
   window match the four digits once more, then click Allow control.
6. Keep both tabs open. On your phone slide to move, tap to click, or scroll
   with two fingers. The hand button holds the left mouse button for dragging.
   Press it again to release. To type, click in a text field on the PC, then
   choose Keyboard, enter your text and press Send.
7. End on the phone or Disconnect in the PC browser stops the session. Use
   Stop controls in the Windows app to revoke input immediately. Ctrl+Alt+F9
   does the same if available. To finish, close the helper and both tabs.

How it works
------------
Glide exchanges temporary pairing details through a web service.
WebRTC carries screen and input directly between your browsers. The Windows
helper has no screen capture code. It receives only the input events from
the PC browser on IPv4 loopback port 43473. It checks the exact website
origin against the two official addresses above, the host header and an in-memory per-session key. It never needs an
inbound firewall exception, admin access, or a startup entry. Closing it
releases the mouse button and stops input. To uninstall, close Glide and
delete the extracted folder. The control grant ends after one hour or after
about 11 seconds without contact from the PC tab.

Treat this like giving someone your physical keyboard. Control applies to the
whole desktop, even if you share just one window. Don't share codes, leave the
session unattended, or use it for passwords and other sensitive information.
It cannot unlock Windows or control administrator prompts.

Troubleshooting
---------------
* If the camera cannot open the QR link, enter the six digits manually.
* Code already used or expired? Use the refresh icon beside the timer.
* PC and phone cannot connect? Check Wi-Fi. Guest networks may isolate devices.
  Keep both tabs awake. A sleeping phone can end a connection.
* Screen works but control is off? Confirm the Windows window is open, allow
  local access for Glide in your browser and click Enable controls. Check your
  confirmation digits. Only one phone at a time can control the desktop.
* Build failed? Extract the entire ZIP into a writable folder. Close previous
  Glide windows. This requires Windows .NET Framework 4.x and its compiler.
* Use the top-right settings button on the website to select Hindi and to
  adjust pointer speed, tap-to-click or vibration on the device in use.

हिन्दी में शुरुआत
-----------------
1. PC और फ़ोन को एक ही Wi-Fi पर रखें। PC पर ZIP को Extract All करें।
2. फ़ाइलें जाँचकर Start Glide.cmd चलाएँ। छोटी विंडो खुली रखें।
3. Open Glide website दबाएँ। फ़ोन से QR स्कैन करें या वेबसाइट के Phone टैब में छह अंक डालें।
4. दोनों डिवाइस पर चार अंक मिलाएँ। PC पर मुख्य स्क्रीन शेयर करें।
5. PC पर Enable controls चुनें। Glide विंडो में वही चार अंक देखकर Allow control दबाएँ।
6. रोकने के लिए फ़ोन पर End या PC पर Disconnect दबाएँ। Windows हेल्पर भी बंद कर दें।
