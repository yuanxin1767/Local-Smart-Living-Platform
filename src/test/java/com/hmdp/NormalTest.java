package com.hmdp;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

public class NormalTest {

    @Test
    void shouldCountConsecutiveSignedDaysFromLowestBit() {
        int bitmap = 0b1110111111111111111111111;

        int count = 0;
        while (true){
            if ((bitmap & 1) == 0){
                    break;
            }else{
                count++;
            }
            bitmap >>>= 1;
        }

        assertEquals(21, count);
    }

    @Test
    void shouldCountConsecutiveSignedDaysWithShiftCheck() {
        int bitmap = 0b1110111111111111111111111;

        int count2 = 0;
        while (true) {
            if(bitmap >>> 1 << 1 == bitmap){
                // 未签到，结束
                break;
            }else{
                // 说明签到了
                count2++;
            }

            bitmap >>>= 1;
        }

        assertEquals(21, count2);
    }
}
