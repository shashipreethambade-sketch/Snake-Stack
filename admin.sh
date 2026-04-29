#!/bin/bash

RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # reset

touch users.txt
touch history.txt

while true; do
    clear
    echo -e "${BLUE}===== SYSTEM MENU =====${NC}"
    echo -e "${YELLOW}1. Login${NC}"
    echo -e "${YELLOW}2. Register${NC}"
    echo -e "${YELLOW}3. Exit${NC}"
    echo ""

    read -p "Choose option: " opt

    if [[ "$opt" == "1" ]]; then
        break   # go to login
    elif [[ "$opt" == "2" ]]; then
    read -p "Enter new username: " new_user
    new_user=$(echo "$new_user" | xargs) # xargs removes leading and trailing whitespace

    if [[ -z "$new_user" || "$new_user" == *" "* || "$new_user" == *":"* ]]; then
        echo -e "${RED}Invalid username (no spaces or ':' allowed)${NC}"
        sleep 2

    elif grep -q "^$new_user:" users.txt; then # ^$new_user: goes to the start of the line so partial matches don't count
        echo -e "${RED}Username already exists${NC}"
        sleep 2

    else
        while true; do
    read -s -p "Enter password: " new_pass # -s hides input while typing
    echo ""
    read -s -p "Confirm password: " confirm_pass
    echo ""

    if [[ "$new_pass" == "$confirm_pass" ]]; then
        break
    else
        echo -e "${RED}Passwords do not match. Try again.${NC}"
    fi
done

echo "$new_user:$new_pass:user" >> users.txt
echo -e "${GREEN}✔ User registered successfully${NC}"
sleep 2
    fi

    elif [[ "$opt" == "3" ]]; then
        exit 0
    else
        echo -e "${RED}Invalid option${NC}"
        sleep 2
    fi
done

while true; do
    clear
    echo -e "${BLUE}--~~~--| LOG IN TO CONTINUE |--~~~--${NC}"
    echo ""
    echo "(Press Ctrl + C anytime to exit)"
    echo ""

    read -r -p "ENTER USERNAME - " user
    user=$(echo "$user" | xargs)

    line=$(grep "^${user}:" users.txt) # finds the full line for this user

    if [ -z "$line" ]; then
    echo ""
    echo -e "${RED}User doesn't exist${NC}"
    echo ""
    echo "1. Change username"
    echo "2. Exit"
    read -r -p "Choose option: " num

    if [ "$num" = "1" ]; then
        continue
    elif [ "$num" = "2" ]; then
        echo "Exiting..."
        exit 0
    else
        echo -e "${RED}Invalid option${NC}"
        sleep 3
        continue
    fi
fi

    stored_pass=$(echo "$line" | cut -d ':' -f2) # extracts the second field (password) using : as delimiter
    role=$(echo "$line" | cut -d ':' -f3 | tr -d '\r') # tr -d '\r' is required if edited in windows(google)

    while true; do
        clear
        echo -e "${BLUE}--~~~--| LOG IN TO CONTINUE |--~~~--${NC}"
        echo "(Press Ctrl + C anytime to exit)"
        echo ""
        echo "USERNAME: $user"
        echo ""

        read -r -s -p "ENTER PASSWORD - " pass
        echo ""

        if [ "$pass" = "$stored_pass" ]; then
            echo -e "${GREEN}Welcome $user${NC}"
            sleep 1
        if [[ "$role" == "user" ]]; then
    while true; do
        clear
        echo -e "${BLUE}===== USER MENU =====${NC}"
        echo -e "${YELLOW}1. View my history${NC}"
        echo -e "${YELLOW}2. Exit${NC}"

        read -p "Choose: " uchoice

        if [[ "$uchoice" == "1" ]]; then
            if [[ ! -f "history.txt" ]]; then
                echo "history.txt not found."
            elif [[ ! -s "history.txt" ]]; then
                echo "No data available."
            else
                grep "] $user |" history.txt || echo -e "${RED}No records found${NC}" # "] $user |" matches the specific format so partial username matches don't appear
            fi
            echo ""
            read -p "Press Enter..."
        elif [[ "$uchoice" == "2" ]]; then
            exit 0
        else
            echo -e "${RED}Invalid option${NC}"
            sleep 2
        fi
        done
        exit 0

        elif [[ "$role" == "admin" ]]; then
            echo -e "${GREEN}Welcome admin $user${NC}"
            sleep 1
            break 2 # break 2 exits both this while loop and the outer login while loop at also
        else
            echo -e "${RED}Unknown role${NC}"
            sleep 2
            break
        fi
    else
            echo -n "Nice try"
            sleep 0.3
            echo -n "."
            sleep 0.3
            echo -n "."
            sleep 0.3
            echo -n "."
            sleep 0.3
            echo ""
            echo -e "${RED}But the password is incorrect ${NC}"
            echo ""

            echo "1. Retry password"
            echo "2. Change username"
            echo "3. Exit"

            read -r -p "Choose option: " num

            if [ "$num" = "1" ]; then
                continue
            elif [ "$num" = "2" ]; then
                break
            elif [ "$num" = "3" ]; then
                echo "Exiting..."
                exit 0
            else
                echo -e "${RED}Invalid option${NC}"
                sleep 3
            fi
        fi
    done
done
while true; do
    clear
    if [[ -f history.txt ]]; then
        # extracts usernames from history.txt and register any that don't exist in users.txt yet with default as a password.
        awk -F'] ' '{print $2}' history.txt | cut -d '|' -f1 | sed 's/^ *//;s/ *$//' | while read u; do
            if [[ -n "$u" ]] && ! grep -q "^$u:" users.txt; then
                echo "$u:default:user" >> users.txt
                echo -e "${YELLOW}Auto-created user: $u${NC}"
            fi
        done
    fi

    echo ""
    echo -e "${BLUE}====== ADMIN DASHBOARD ======${NC}"
    echo ""
    echo -e "${YELLOW}1. View recent games${NC}"
    echo -e "${YELLOW}2. Filter by user${NC}"
    echo -e "${YELLOW}3. Analytics${NC}"
    echo -e "${YELLOW}4. Sort data${NC}"
    echo -e "${YELLOW}5. Log rotation${NC}"
    echo -e "${YELLOW}6. Delete entries${NC}"
    echo -e "${YELLOW}7. Add Admin${NC}"
    echo -e "${YELLOW}8. Exit${NC}"
    echo ""
    echo -e "${BLUE}=============================${NC}"
    read -r -p "Choose option: " choice
    if [[ "$choice" == "1" ]]; then
      clear
      if [[ ! -f "history.txt" ]]; then
          echo -e "${RED}history.txt not found${NC}"
      elif [[ ! -s "history.txt" ]]; then
          echo -e "${RED}No data available${NC}"
      else
          tail -n 10 history.txt
      fi
      echo ""
      read -p "Press Enter to continue..."
    elif [[ "$choice" == "2" ]]; then
        read -r -p "Enter username: " user
        user=$(echo "$user" | xargs)
        if [[ -z "$user" ]]; then
            echo -e "${RED}Username cannot be empty${NC}"
        elif [[ ! -f "history.txt" ]]; then
            echo -e "${RED}history.txt not found${NC}"
        elif [[ ! -s "history.txt" ]]; then
            echo -e "${RED}No data available${NC}"
        else
            grep "] $user |" history.txt || echo -e "${RED}No records found${NC}"
        fi
    echo ""
    read -p "Press Enter to continue..."
    elif [[ "$choice" == "3" ]]; then
        echo "Filter options:"
        echo ""
        echo "1.Full file"
        echo "2.Timestamp"
        read -r -p "Choose option: " choose
        if [[ "$choose" == "1" ]]; then

            if [[ ! -f "history.txt" ]]; then
                echo -e "${RED}history.txt not found${NC}"
            elif [[ ! -s "history.txt" ]]; then
                echo -e "${RED}No data available${NC}"
        else
        # awk reads the whole file at once and accumulates stats, then prints them all in the ned block
        awk -F'|' '{
            score += $2
            duration += $4
            total++

            if ($2 > max_score) max_score = $2
            if (min_score == "" || $2 < min_score) min_score = $2

            if ($3 ~ /WALL/) wall++
            if ($3 ~ /SELF/) self++
        }
        END {
            if (total > 0) {
                printf "Total Games: %d\n", total
                printf "Mean Score: %.2f\n", score/total
                printf "Mean Duration: %.2f\n", duration/total

                printf "Max Score: %d\n", max_score
                printf "Min Score: %d\n", min_score

                printf "Wall Deaths: %d\n", wall
                printf "Self Deaths: %d\n", self

                printf "Wall Death Fraction: %.2f\n", wall/total

                if (wall > self)
                    print "Most Common Death: WALL"
                else if (self > wall)
                    print "Most Common Death: SELF"
                else
                    print "Most Common Death: Equal"
            } else {
                print "No valid data"
            }
        }' history.txt
        echo ""
        read -p "Press Enter to continue..."
        fi
        fi
        elif [[ "$choose" == "2" ]]; then
        echo "1.Up to timestamp"
        echo "2.After timestamp"
        echo "3.Between timestamps"
        read -r -p "Choose option: " tchoose
        if [[ "$tchoose" == "1" ]]; then
        echo "Timestamp format: YYYY-MM-DD HH:MM:SS"
        read -r -p "Enter timestamp: " ts
        # match(...) pulls the timestamp out of brackets, then t[1] <= ts filters lines
        awk -v ts="$ts" '
        match($0, /\[(.*?)\]/, t)
        t[1] <= ts
        ' history.txt | awk -F'|' '
        {
            score += $2
            duration += $4
            total++

            if ($2 > max_score) max_score = $2
            if (min_score == "" || $2 < min_score) min_score = $2

            if ($3 ~ /WALL/) wall++
            if ($3 ~ /SELF/) self++
        }
        END {
            if (total > 0) {
                printf "Total Games: %d\n", total
                printf "Mean Score: %.2f\n", score/total
                printf "Mean Duration: %.2f\n", duration/total

                printf "Max Score: %d\n", max_score
                printf "Min Score: %d\n", min_score

                printf "Wall Deaths: %d\n", wall
                printf "Self Deaths: %d\n", self
                printf "Wall Death Fraction: %.2f\n", wall/total
            } else {
                print "No valid data"
            }
        }
        '
        elif [[ "$tchoose" == "2" ]]; then
        echo "Timestamp format: YYYY-MM-DD HH:MM:SS"
        read -r -p "Enter timestamp: " ts
        awk -v ts="$ts" '
        match($0, /\[(.*?)\]/, t)
        t[1] > ts
        ' history.txt | awk -F'|' '
         {
            score += $2
            duration += $4
            total++

            if ($2 > max_score) max_score = $2
            if (min_score == "" || $2 < min_score) min_score = $2

            if ($3 ~ /WALL/) wall++
            if ($3 ~ /SELF/) self++
        }
        END {
            if (total > 0) {
                printf "Total Games: %d\n", total
                printf "Mean Score: %.2f\n", score/total
                printf "Mean Duration: %.2f\n", duration/total

                printf "Max Score: %d\n", max_score
                printf "Min Score: %d\n", min_score

                printf "Wall Deaths: %d\n", wall
                printf "Self Deaths: %d\n", self
                printf "Wall Death Fraction: %.2f\n", wall/total
            } else {
                print "No valid data"
            }
        }
        '
        elif [[ "$tchoose" == "3" ]]; then
    echo "Timestamp format: YYYY-MM-DD HH:MM:SS"
    read -r -p "Enter start timestamp: " ts1
    read -r -p "Enter end timestamp: " ts2

    awk -v ts1="$ts1" -v ts2="$ts2" '
    match($0, /\[(.*?)\]/, t)
    t[1] >= ts1 && t[1] <= ts2
    ' history.txt | awk -F'|' '{
        score += $2
        duration += $4
        total++

        if ($2 > max_score) max_score = $2
        if (min_score == "" || $2 < min_score) min_score = $2

        if ($3 ~ /WALL/) wall++
        if ($3 ~ /SELF/) self++
    }
    END {
        if (total > 0) {
            printf "Total Games: %d\n", total
            printf "Mean Score: %.2f\n", score/total
            printf "Mean Duration: %.2f\n", duration/total

            printf "Max Score: %d\n", max_score
            printf "Min Score: %d\n", min_score

            printf "Wall Deaths: %d\n", wall
            printf "Self Deaths: %d\n", self

            printf "Wall Death Fraction: %.2f\n", wall/total
        } else {
            print "No valid data"
        }
    }'

else
    echo -e "${RED}Invalid option${NC}"
fi
    elif [[ "$choice" == "4" ]]; then
        echo "Option 4 selected"

    echo "Sort by:"
    echo "1. Username"
    echo "2. Score"
    echo "3. Timestamp (default)"
    read -r -p "Choose option: " sort_choice

    if [[ ! -f "history.txt" ]]; then
        echo -e "${RED}history.txt not found.${NC}"

    elif [[ ! -s "history.txt" ]]; then
        echo -e "${RED}No data available${NC}"

    else
        if [[ "$sort_choice" == "1" ]]; then
            sort -t '|' -k1 history.txt # sort on the first field (name)
        elif [[ "$sort_choice" == "2" ]]; then
            sort -t '|' -k2 -n history.txt # -n sorts numerically so 10 comes after 9, not after 1
        else
            sort history.txt
        fi
    fi

    echo ""
    read -p "Press Enter to continue..."
    elif [[ "$choice" == "5" ]]; then
        echo "Option 5 selected"

    if [[ ! -f "history.txt" ]]; then
       echo -e "${RED}history.txt not found.${NC}"

    elif [[ ! -s "history.txt" ]]; then
        echo -e "${RED}No data available${NC}"

    else
        backup="history_$(date +%Y%m%d_%H%M%S).txt" # timestamped filenames so backups don't overrwrite each other
        cp history.txt "$backup"
        tail -n 10 history.txt > temp.txt # keeps only the last 10 lines
        mv temp.txt history.txt

        echo -e "${GREEN}✔ Log rotated successfully${NC}"
        echo -e "${GREEN}Backup saved as: $backup${NC}"
    fi
    echo ""
    read -p "Press Enter to continue..."
    elif [[ "$choice" == "6" ]]; then
        echo "Option 6 selected"
    echo "Delete options:"
    echo "1. Delete by username"
    echo "2. Delete invalid format entries"
    echo "3. Delete by timestamp"
    read -r -p "Choose option: " del_choice

    if [[ ! -f "history.txt" ]]; then
        echo -e "${RED}history.txt not found.${NC}"

    elif [[ ! -s "history.txt" ]]; then
        echo -e "${RED}No data available${NC}"

    else
        if [[ "$del_choice" == "1" ]]; then
            read -r -p "Enter username: " user
            user=$(echo "$user" | xargs)


            if [[ -z "$user" ]]; then
                echo -e "${RED}Username cannot be empty${NC}"
            else
                echo ""
                echo "Matching entries..."
                grep "] $user |" history.txt || echo -e "${RED}No records found${NC}"

                echo ""
                read -r -p "Confirm delete? (y/n): " confirm

                if [[ "$confirm" == "y" ]]; then

    line=$(grep -m 1 "^${user}:" users.txt) # -m 1 stops after the first match

    if [[ -z "$line" ]]; then
        echo -e "${RED}User not found in users.txt${NC}"
    else
        role=$(echo "$line" | cut -d ':' -f3)

        if [[ "$role" == "admin" ]]; then
            echo -e "${RED}Cannot delete admin user${NC}"
        else
            sed -i "/] $user |/d" history.txt # -i edits the file in place and /d deletes matching lines
            sed -i "/^$user:/d" users.txt

            echo -e "${GREEN}User and all records deleted${NC}"
        fi
    fi

else
    echo -e "${YELLOW}Deletion cancelled${NC}"
fi
            fi

        elif [[ "$del_choice" == "2" ]]; then
            echo "This will remove improperly formatted lines."
            read -r -p "Confirm delete invalid entries? (y/n): " confirm

            if [[ "$confirm" == "y" ]]; then
                sed -i '/^\[[0-9]\{4\}-/!d' history.txt # keep only lines starting with [YYYY-, deletnig everything else
                echo "Invalid entries removed."
            else
                echo "Cancelled."
            fi

        elif [[ "$del_choice" == "3" ]]; then
            read -r -p "Enter timestamp:" timestamp
            if [[ -z "$timestamp" ]]; then
                echo "timestamp cannot be empty"
            else
                echo ""
                echo "Matching entries..."
                grep "\[$timestamp\]" history.txt || echo "No records found"
                echo ""
                read -r -p "Confirm delete? (y/n): " confirm

                if [[ "$confirm" == "y" ]]; then
                    sed -i "/\[$timestamp\]/d" history.txt
                    echo "Entries deleted."
                else
                    echo "Deletion cancelled."
                fi
            fi

        else
            echo -e "${RED}Invalid option${NC}"
        fi
    fi

    echo ""
    read -p "Press Enter to continue..."

    elif [[ "$choice" == "7" ]]; then

    read -r -p "Enter new admin username: " new_admin
new_admin=$(echo "$new_admin" | xargs)

if [[ -z "$new_admin" || "$new_admin" == *" "* || "$new_admin" == *":"* ]]; then
    echo -e "${RED}Invalid username${NC}"

elif grep -q "^${new_admin}:" users.txt; then
    echo -e "${YELLOW}User already exists${NC}"

else
    read -r -s -p "Enter password: " pass
    echo ""
    echo "$new_admin:$pass:admin" >> users.txt
    echo -e "${GREEN}✔ Admin added successfully${NC}"
fi

    echo ""
    read -p "Press Enter to continue..."

    elif [[ "$choice" == "8" ]]; then
        echo "Exiting..."
        exit 0
    else
        echo -e "${RED}Invalid option${NC}"
        sleep 1
        echo "Reloading Admin Dashboard"
        sleep 3
        fi
done
