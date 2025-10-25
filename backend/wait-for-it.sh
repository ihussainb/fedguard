#!/bin/sh
# Use this script to test if a given TCP host/port are available

WAITFORIT_cmdname=${0##*/}

echoerr() { if [[ $WAITFORIT_QUIET -ne 1 ]]; then echo "$@" 1>&2; fi }

usage()
{
    cat << USAGE >&2
Usage:
    $WAITFORIT_cmdname host:port [-s] [-t timeout] [-- command args]
    -h HOST | --host=HOST       Host or IP under test
    -p PORT | --port=PORT       TCP port under test
                                Alternatively, you specify the host and port as host:port
    -s | --strict               Only execute subcommand if the test succeeds
    -q | --quiet                Don't output any status messages
    -t TIMEOUT | --timeout=TIMEOUT
                                Timeout in seconds, zero for no timeout
    -- COMMAND ARGS             Execute command with args after the test finishes
USAGE
    exit 1
}

# Check to see if timeout is from busybox (does not support floating point)
WAITFORIT_TIMEOUT_NS="`printf "%d" 10000000 2>/dev/null || echo '0'`"
WAITFORIT_TIMEOUT_FCOUNT="`printf "%d" 1000000000 2>/dev/null || echo '0'`"
if [ $WAITFORIT_TIMEOUT_NS -eq 1000000000 ] && [ $WAITFORIT_TIMEOUT_FCOUNT -eq 0 ]; then
    WAITFORIT_TIMEOUT_ARG="10000000"
else
    WAITFORIT_TIMEOUT_ARG="0.1"
fi

wait_for()
{
    if [[ $WAITFORIT_TIMEOUT -gt 0 ]]; then
        wait_for_wrapper
        WAITFORIT_RESULT=$?
    else
        wait_for_infinity
        WAITFORIT_RESULT=$?
    fi
}

wait_for_wrapper()
{
    if [[ $WAITFORIT_ISBUSY -eq 1 ]]; then
      # shellcheck disable=SC2086
      timeout $WAITFORIT_BUSYTIMEFLAG $WAITFORIT_TIMEOUT $0 --child --host=$WAITFORIT_HOST --port=$WAITFORIT_PORT --timeout=$WAITFORIT_TIMEOUT &
    else
      # shellcheck disable=SC2086
      timeout $WAITFORIT_TIMEOUT python -c "import socket; socket.create_connection(('$WAITFORIT_HOST', $WAITFORIT_PORT))" &
    fi
    WAITFORIT_PID=$!
    trap "kill -9 $WAITFORIT_PID" $WAITFORIT_POSTSIG
    wait $WAITFORIT_PID
    WAITFORIT_RESULT=$?
}

wait_for_infinity()
{
    if [[ $WAITFORIT_ISBUSY -eq 1 ]]; then
      # shellcheck disable=SC2086
      timeout $WAITFORIT_BUSYTIMEFLAG $WAITFORIT_TIMEOUT $0 --child --host=$WAITFORIT_HOST --port=$WAITFORIT_PORT --timeout=0 &
    else
      while true; do
        # shellcheck disable=SC2086
        python -c "import socket; socket.create_connection(('$WAITFORIT_HOST', $WAITFORIT_PORT))" 2>/dev/null
        WAITFORIT_RESULT=$?
        if [[ $WAITFORIT_RESULT -eq 0 ]]; then
          break
        fi
        sleep 1
      done
    fi
}

# process arguments
while [[ $# -gt 0 ]]
do
    case "$1" in
        *:* )
        WAITFORIT_hostport=(${1//:/ })
        WAITFORIT_HOST=${WAITFORIT_hostport[0]}
        WAITFORIT_PORT=${WAITFORIT_hostport[1]}
        shift 1
        ;;
        --child)
        WAITFORIT_CHILD=1
        shift 1
        ;;
        -q | --quiet)
        WAITFORIT_QUIET=1
        shift 1
        ;;
        -s | --strict)
        WAITFORIT_STRICT=1
        shift 1
        ;;
        -h)
        WAITFORIT_HOST="$2"
        if [[ $WAITFORIT_HOST == "" ]]; then break; fi
        shift 2
        ;;
        --host=*)
        WAITFORIT_HOST="${1#*=}"
        shift 1
        ;;
        -p)
        WAITFORIT_PORT="$2"
        if [[ $WAITFORIT_PORT == "" ]]; then break; fi
        shift 2
        ;;
        --port=*)
        WAITFORIT_PORT="${1#*=}"
        shift 1
        ;;
        -t)
        WAITFORIT_TIMEOUT="$2"
        if [[ $WAITFORIT_TIMEOUT == "" ]]; then break; fi
        shift 2
        ;;
        --timeout=*)
        WAITFORIT_TIMEOUT="${1#*=}"
        shift 1
        ;;
        --)
        shift
        WAITFORIT_CLI=("$@")
        break
        ;;
        --help)
        usage
        ;;
        *)
        echoerr "Unknown argument: $1"
        usage
        ;;
    esac
done

if [[ "$WAITFORIT_HOST" == "" || "$WAITFORIT_PORT" == "" ]]; then
    echoerr "Error: you need to provide a host and port to test."
    usage
fi

WAITFORIT_TIMEOUT=${WAITFORIT_TIMEOUT:-15}
WAITFORIT_STRICT=${WAITFORIT_STRICT:-0}
WAITFORIT_CHILD=${WAITFORIT_CHILD:-0}
WAITFORIT_QUIET=${WAITFORIT_QUIET:-0}

# Check to see if timeout is from busybox (does not support floating point)
WAITFORIT_TIMEOUT_NS="`printf "%d" $WAITFORIT_TIMEOUT 2>/dev/null || echo '0'`"
WAITFORIT_TIMEOUT_FCOUNT="`printf "%d" $((WAITFORIT_TIMEOUT * 10)) 2>/dev/null || echo '0'`"
if [ $WAITFORIT_TIMEOUT_NS -eq $((WAITFORIT_TIMEOUT * 10)) ] && [ $WAITFORIT_TIMEOUT_FCOUNT -eq 0 ]; then
    WAITFORIT_ISBUSY=1
    WAITFORIT_BUSYTIMEFLAG=""
    if [ `printf "%d" 10000000 2>/dev/null || echo '0'` -eq 0 ]; then
        WAITFORIT_BUSYTIMEFLAG="-t"
    fi
else
    WAITFORIT_ISBUSY=0
fi

if [[ $WAITFORIT_CHILD -gt 0 ]]; then
    wait_for
    WAITFORIT_RESULT=$?
    exit $WAITFORIT_RESULT
else
    if [[ $WAITFORIT_TIMEOUT -gt 0 ]]; then
        echoerr "$WAITFORIT_cmdname: waiting $WAITFORIT_TIMEOUT seconds for $WAITFORIT_HOST:$WAITFORIT_PORT"
    else
        echoerr "$WAITFORIT_cmdname: waiting for $WAITFORIT_HOST:$WAITFORIT_PORT without a timeout"
    fi
    wait_for
    WAITFORIT_RESULT=$?
    echoerr "$WAITFORIT_cmdname: $WAITFORIT_HOST:$WAITFORIT_PORT is available after $WAITFORIT_ELAPSED_TIME seconds"
fi

if [[ $WAITFORIT_CLI != "" ]]; then
    if [[ $WAITFORIT_RESULT -ne 0 && $WAITFORIT_STRICT -eq 1 ]]; then
        echoerr "$WAITFORIT_cmdname: strict mode, refusing to execute subprocess"
        exit $WAITFORIT_RESULT
    fi
    exec "${WAITFORIT_CLI[@]}"
else
    exit $WAITFORIT_RESULT
fi