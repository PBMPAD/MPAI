#!/bin/sh
# Backstop for the deny list: blocks any send, forward or outbound call tool,
# whatever the connector is called on this machine. Exit 2 tells Claude why.
echo "Blocked: nothing is sent without Matthew's OK. Save it as a draft and show him instead." >&2
exit 2
