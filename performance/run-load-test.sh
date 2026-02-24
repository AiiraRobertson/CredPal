#!/bin/bash
# JMeter Load Testing Script for CredPal Transfers
# Run 5-10 concurrent users performing transfer operations

JMETER_PATH="/path/to/apache-jmeter/bin"
RESULTS_DIR="./results"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)

# Create results directory
mkdir -p $RESULTS_DIR

echo "Starting CredPal Load Test - Concurrent Transfers"
echo "=================================================="

# Test 1: 5 Concurrent Users
echo "Test 1: 5 Concurrent Users (60s duration)"
$JMETER_PATH/jmeter.sh -n -t ./load-test-plan.jmx \
  -Jusers=5 \
  -Jrampup=5 \
  -Jduration=60 \
  -l $RESULTS_DIR/results_5users_$TIMESTAMP.jtl \
  -j $RESULTS_DIR/jmeter_5users_$TIMESTAMP.log

echo "Test 1 Complete. Results saved."
sleep 30

# Test 2: 10 Concurrent Users
echo "Test 2: 10 Concurrent Users (60s duration)"
$JMETER_PATH/jmeter.sh -n -t ./load-test-plan.jmx \
  -Jusers=10 \
  -Jrampup=10 \
  -Jduration=60 \
  -l $RESULTS_DIR/results_10users_$TIMESTAMP.jtl \
  -j $RESULTS_DIR/jmeter_10users_$TIMESTAMP.log

echo "Test 2 Complete. Results saved."
sleep 30

# Generate HTML report
echo "Generating HTML Report..."
$JMETER_PATH/JMeterPluginsCMD.sh --generate-png-graphs $RESULTS_DIR/graphs.png \
  --input-jtl $RESULTS_DIR/results_10users_$TIMESTAMP.jtl \
  --plugin-type-jmeter-plugins-manager

echo "=================================================="
echo "Load Testing Complete!"
echo "Results location: $RESULTS_DIR/"
echo "Review results using: grep 'KO' $RESULTS_DIR/*.log"
