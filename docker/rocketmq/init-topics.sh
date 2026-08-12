set -eu

NAMESRV_ADDR=rocketmq-namesrv:9876
CLUSTER=DefaultCluster

until sh mqadmin clusterList -n "${NAMESRV_ADDR}" 2>/dev/null | grep -q "${CLUSTER}"; do
  echo "Waiting for RocketMQ broker..."
  sleep 3
done

until sh mqadmin updateTopic -n "${NAMESRV_ADDR}" -c "${CLUSTER}" -t seckill-order-topic; do
  echo "Waiting to create seckill-order-topic..."
  sleep 3
done

until sh mqadmin updateTopic -n "${NAMESRV_ADDR}" -c "${CLUSTER}" -t order-timeout-topic; do
  echo "Waiting to create order-timeout-topic..."
  sleep 3
done

sh mqadmin topicList -n "${NAMESRV_ADDR}"
