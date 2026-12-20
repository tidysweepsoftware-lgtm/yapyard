# a hidden Wayland desktop with sound and the sharing question answered by itself
export XDG_RUNTIME_DIR=/tmp/xrw HOME=/tmp/wayhome; rm -rf $XDG_RUNTIME_DIR; mkdir -p -m 700 $XDG_RUNTIME_DIR; mkdir -p $HOME/.config/xdg-desktop-portal-wlr $HOME/.config/xdg-desktop-portal
unset DISPLAY WAYLAND_DISPLAY PULSE_SERVER; export XDG_CURRENT_DESKTOP=sway XDG_SESSION_TYPE=wayland LIBGL_ALWAYS_SOFTWARE=1
printf '[screencast]\nmax_fps=30\nchooser_type=none\noutput_name=HEADLESS-1\n' > $HOME/.config/xdg-desktop-portal-wlr/config
printf '[preferred]\ndefault=wlr\n' > $HOME/.config/xdg-desktop-portal/portals.conf
printf 'xwayland disable\noutput HEADLESS-1 resolution 1600x900 bg #336699 solid_color\n' > /tmp/sway.conf
pipewire >/tmp/pw.log 2>&1 & pipewire-pulse >/tmp/pwp.log 2>&1 & sleep 1; wireplumber >/tmp/wp.log 2>&1 &
WLR_BACKENDS=headless WLR_LIBINPUT_NO_DEVICES=1 WLR_RENDERER=pixman sway -c /tmp/sway.conf >/tmp/sway.log 2>&1 &
sleep 2; export WAYLAND_DISPLAY=$(ls $XDG_RUNTIME_DIR | grep -m1 '^wayland-[0-9]$'); echo "wayland: $WAYLAND_DISPLAY"
dbus-update-activation-environment WAYLAND_DISPLAY XDG_CURRENT_DESKTOP XDG_SESSION_TYPE XDG_RUNTIME_DIR HOME 2>/dev/null
/usr/lib/xdg-desktop-portal-wlr -l INFO >/tmp/xdpw.log 2>&1 & sleep 1; /usr/lib/xdg-desktop-portal -v >/tmp/xdp.log 2>&1 & sleep 2
pactl load-module module-null-sink sink_name=speakers >/dev/null; pactl set-default-sink speakers; pactl info | grep -E "Server Name|Default Sink"
"$@"; pkill -u tester sway; pkill -u tester -f xdg-desktop; pkill -u tester wireplumber; pkill -u tester pipewire
