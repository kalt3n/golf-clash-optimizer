# Golf Clash Optimizer

A free Windows app that works out the best Golf Clash bag from the clubs you own, and which upgrade to go for next.

**[Download GolfClashOptimizer.exe](https://github.com/kalt3n/golf-clash-optimizer/releases/latest/download/GolfClashOptimizer.exe)** for Windows 10 or 11, 64-bit.

1. Put the file in a folder of its own and open it. There is nothing to install.
2. Windows may say “Windows protected your PC”, because the app isn't signed. Choose **More info → Run anyway**. No such button? See the [FAQ](#faq).
3. Choose whether you want a desktop shortcut.
4. Import screenshots of your clubs or type in their levels, and take the short tutorial. The app shows you how to take the screenshots on iPhone, iPad and Android.

It updates itself from this page. Your clubs, bags and settings stay on your computer, in the `GolfClashOptimizer-data` folder next to the app.

## What it does
- Picks the best club you own for every slot of up to five bags, each with its own goal, such as Par 5 or Shootout
- Builds a bag for the tour you play, and shows how to play each hole with it
- Explains power slicing and dunking
- Shows the closest worthwhile upgrade and how many cards it needs
- Reads your clubs from screenshots, on your computer
- Compares clubs side by side, finds the best set of perks, and prints wind cards

Three models can score the clubs: **ROB** (the default, fitted to what ten independent sources say about the clubs), **TCB** (community tier list and advice) and **CUS** (your own weights).

## FAQ

### What if I don't see “Run anyway”?
1. Click **More info** in the message first. The button is hidden until you do.
2. Still not there? Close the message, right-click `GolfClashOptimizer.exe` and choose **Properties**. On the **General** tab, tick **Unblock** at the bottom, click **OK**, and open the app again.
3. If Windows 11 still blocks it, **Smart App Control** may be on. Look in **Windows Security → App & browser control**. It blocks unsigned apps it doesn't recognize, and [Microsoft offers no way to allow just one app](https://support.microsoft.com/windows/smart-app-control-faq-285ea03d-fa88-4d56-882e-6698afdb7003). To run this app there, you would have to turn Smart App Control off, which lowers the protection for everything on your PC. Check Microsoft's page before you decide, because turning it back on isn't always simple.
4. On a work or school PC, the administrator may have removed the choice. Use your own PC instead.

Only do this for a file you downloaded from this page.

### Why does Windows warn me about the app?
The app isn't signed. A signature tells Windows who published an app, and Windows warns about unsigned apps that few people have downloaded. The warning doesn't mean that a virus was found. GitHub builds the .exe from the files on this page and starts it once as a test. Each [release](https://github.com/kalt3n/golf-clash-optimizer/releases/latest) lists the file's SHA-256 checksum in `SHA256SUMS.txt` if you want to compare it with your download.

### Does it connect to my Golf Clash account or send my data anywhere?
No. It never asks for your game login and doesn't connect to the game. It only knows the clubs you type in or import, and it reads screenshots on your own computer. It goes online to check this page for a new version and download it, and it sends nothing about you or your clubs.

### How do I update the app, and will I lose my clubs?
Updates are automatic. The app looks for a new version each time it starts, then you can press **Use it now** or let it switch the next time you open it. Your clubs, bags and settings are kept. Now and then the app may ask you to download a new app file: put it in the same folder, in place of the old one.

### How do I move everything to another computer?
Close the app, then copy `GolfClashOptimizer.exe` and the `GolfClashOptimizer-data` folder together. Or choose **Settings → Save full backup** on the old computer and open that file with **Settings → Restore backup** on the new one. Restoring replaces everything already in the app there.

More: [user guide](docs/USER_GUIDE.md) · [open-source parts in the app](docs/LICENSES.md)

This is a fan project. It isn't connected to Playdemic or Electronic Arts.
